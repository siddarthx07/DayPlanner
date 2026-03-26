import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'
import { format } from 'date-fns'
import { CheckCircle2, ArrowRight, RotateCcw, Trash2, Loader, Moon, BarChart2 } from 'lucide-react'

export default function Review() {
  const { user, tasks, setTasks, today, tomorrow } = useApp()
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [note, setNote] = useState('')
  const [savingNote, setSavingNote] = useState(false)
  const [weekStats, setWeekStats] = useState(null)

  const todayTasks = tasks.filter(t => t.scheduled_for === today)
  const completedTasks = todayTasks.filter(t => t.status === 'done')
  const incompleteTasks = todayTasks.filter(t => t.status !== 'done')
  const completionRate = todayTasks.length > 0
    ? Math.round((completedTasks.length / todayTasks.length) * 100)
    : 0

  // Load week stats
  useEffect(() => {
    const loadWeekStats = async () => {
      const sevenDaysAgo = format(new Date(Date.now() - 7 * 86400000), 'yyyy-MM-dd')
      const { data } = await supabase
        .from('tasks')
        .select('status, scheduled_for')
        .eq('user_id', user.id)
        .gte('scheduled_for', sevenDaysAgo)
        .lte('scheduled_for', today)
      
      if (data) {
        const total = data.length
        const done = data.filter(t => t.status === 'done').length
        setWeekStats({ total, done, rate: total > 0 ? Math.round((done / total) * 100) : 0 })
      }
    }
    loadWeekStats()
  }, [today])

  const rolloverTask = async (task) => {
    const { data, error } = await supabase
      .from('tasks')
      .insert({ ...task, id: undefined, scheduled_for: tomorrow, status: 'pending', created_at: undefined })
      .select().single()
    
    if (!error && data) {
      setTasks(prev => [...prev, data])
      // Mark original as rolled
      await supabase.from('tasks').update({ status: 'rolled' }).eq('id', task.id)
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: 'rolled' } : t))
    }
  }

  const discardTask = async (id) => {
    await supabase.from('tasks').update({ status: 'discarded' }).eq('id', id)
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status: 'discarded' } : t))
  }

  const rolloverAll = async () => {
    setLoading(true)
    const pending = incompleteTasks.filter(t => t.status === 'pending')
    for (const task of pending) await rolloverTask(task)
    setLoading(false)
  }

  const saveNote = async () => {
    if (!note.trim()) return
    setSavingNote(true)
    await supabase.from('daily_notes').upsert({
      user_id: user.id,
      note_date: today,
      content: note.trim()
    }, { onConflict: 'user_id,note_date' })
    setSavingNote(false)
    setDone(true)
  }

  const pendingIncomplete = incompleteTasks.filter(t => t.status === 'pending')

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <Moon size={20} className="text-accent" />
          <h1 className="font-display text-2xl font-semibold text-text">End-of-Day Review</h1>
        </div>
        <p className="text-text-muted text-sm">{format(new Date(), 'EEEE, MMMM d')}</p>
      </div>

      {done ? (
        <div className="card p-10 text-center animate-slide-up">
          <div className="text-5xl mb-4">🌙</div>
          <h2 className="font-display text-2xl font-semibold text-text mb-2">All done!</h2>
          <p className="text-text-muted">Great review. Sleep well and crush tomorrow.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Today's score */}
          <div className="card p-6">
            <h2 className="font-semibold text-text mb-4 flex items-center gap-2">
              <CheckCircle2 size={17} className="text-sage" /> Today's Score
            </h2>
            <div className="flex items-center gap-4 mb-4">
              <div className="text-4xl font-display font-bold text-text">{completionRate}%</div>
              <div className="flex-1">
                <div className="h-3 bg-bg rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-sage to-accent rounded-full transition-all duration-1000"
                    style={{ width: `${completionRate}%` }} />
                </div>
                <p className="text-text-muted text-xs font-mono mt-1.5">
                  {completedTasks.length} of {todayTasks.length} tasks completed
                </p>
              </div>
            </div>

            {/* Completed list */}
            {completedTasks.length > 0 && (
              <div className="space-y-1.5">
                {completedTasks.map(t => (
                  <div key={t.id} className="flex items-center gap-2 text-sm text-text-muted">
                    <CheckCircle2 size={13} className="text-sage shrink-0" />
                    <span className="line-through truncate">{t.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Incomplete tasks */}
          {pendingIncomplete.length > 0 && (
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-text">Incomplete Tasks ({pendingIncomplete.length})</h2>
                <button onClick={rolloverAll} disabled={loading}
                  className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1.5">
                  {loading ? <Loader size={12} className="animate-spin" /> : <RotateCcw size={12} />}
                  Roll All to Tomorrow
                </button>
              </div>
              <div className="space-y-2">
                {pendingIncomplete.map(task => (
                  <div key={task.id} className="flex items-center gap-3 p-3 bg-bg rounded-xl border border-bg-border">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${
                      task.priority === 'high' ? 'bg-coral' :
                      task.priority === 'medium' ? 'bg-accent' : 'bg-sage'
                    }`} />
                    <span className="text-text text-sm flex-1 truncate">{task.title}</span>
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => rolloverTask(task)}
                        title="Move to Tomorrow"
                        className="text-text-muted hover:text-accent transition-colors p-1">
                        <ArrowRight size={14} />
                      </button>
                      <button onClick={() => discardTask(task.id)}
                        title="Discard"
                        className="text-text-muted hover:text-coral transition-colors p-1">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Weekly summary */}
          {weekStats && (
            <div className="card p-6">
              <h2 className="font-semibold text-text mb-4 flex items-center gap-2">
                <BarChart2 size={17} className="text-sky" /> This Week
              </h2>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-display font-bold text-text">{weekStats.total}</p>
                  <p className="text-text-muted text-xs font-mono">tasks total</p>
                </div>
                <div>
                  <p className="text-2xl font-display font-bold text-sage">{weekStats.done}</p>
                  <p className="text-text-muted text-xs font-mono">completed</p>
                </div>
                <div>
                  <p className="text-2xl font-display font-bold text-accent">{weekStats.rate}%</p>
                  <p className="text-text-muted text-xs font-mono">success rate</p>
                </div>
              </div>
            </div>
          )}

          {/* End of day note */}
          <div className="card p-6">
            <h2 className="font-semibold text-text mb-3">Reflection Note</h2>
            <p className="text-text-muted text-sm mb-3">What went well? What will you do differently tomorrow?</p>
            <textarea
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Today I learned..."
              rows={4}
              className="input resize-none"
            />
            <button onClick={saveNote} disabled={savingNote}
              className="btn-primary mt-3 flex items-center gap-2">
              {savingNote ? <Loader size={14} className="animate-spin" /> : <Moon size={14} />}
              Finish Review & Sleep Well
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
