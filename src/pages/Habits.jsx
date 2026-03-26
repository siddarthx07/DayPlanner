import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'
import { format, subDays, eachDayOfInterval } from 'date-fns'
import { Plus, Trash2, Flame, Loader } from 'lucide-react'

const FREQUENCIES = ['daily', 'weekly', 'monthly']
const HABIT_ICONS = ['💪', '📚', '🧘', '💧', '🏃', '🍎', '😴', '✍️', '🎯', '💊']

function HabitCard({ habit, today, onToggle, onDelete }) {
  const completions = habit.habit_completions || []
  const doneToday = completions.some(c => c.completed_on === today)
  const [toggling, setToggling] = useState(false)

  // Calculate streak
  let streak = 0
  const checkDate = new Date(today)
  while (true) {
    const dateStr = format(checkDate, 'yyyy-MM-dd')
    if (completions.some(c => c.completed_on === dateStr)) {
      streak++
      checkDate.setDate(checkDate.getDate() - 1)
    } else break
  }

  // Last 7 days for mini calendar
  const last7 = eachDayOfInterval({
    start: subDays(new Date(), 6),
    end: new Date()
  }).map(d => format(d, 'yyyy-MM-dd'))

  const handleToggle = async () => {
    setToggling(true)
    await onToggle(habit.id)
    setToggling(false)
  }

  return (
    <div className={`card p-5 transition-all ${doneToday ? 'border-sage/30' : ''}`}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <button onClick={handleToggle} disabled={toggling}
            className={`w-12 h-12 rounded-2xl text-2xl flex items-center justify-center border-2 transition-all ${
              doneToday
                ? 'bg-sage/20 border-sage shadow-[0_0_12px_rgba(82,199,160,0.2)]'
                : 'bg-bg border-bg-border hover:border-sage/50'
            }`}>
            {toggling ? <Loader size={16} className="animate-spin text-text-muted" /> : habit.icon || '✅'}
          </button>
          <div>
            <p className="text-text font-semibold">{habit.title}</p>
            <span className="tag text-xs bg-sky/10 text-sky border border-sky/20">{habit.frequency}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {streak > 0 && (
            <div className="flex items-center gap-1 text-accent">
              <Flame size={14} />
              <span className="text-sm font-mono font-semibold">{streak}</span>
            </div>
          )}
          <button onClick={() => onDelete(habit.id)}
            className="text-text-dim hover:text-coral transition-colors">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Mini calendar - last 7 days */}
      <div className="flex gap-1.5">
        {last7.map(date => {
          const done = completions.some(c => c.completed_on === date)
          const isToday = date === today
          return (
            <div key={date} title={format(new Date(date), 'MMM d')}
              className={`flex-1 h-6 rounded-md transition-all ${
                done ? 'bg-sage/70' :
                isToday ? 'bg-bg-hover border border-dashed border-bg-border' :
                'bg-bg-hover'
              }`} />
          )
        })}
      </div>
      <div className="flex justify-between mt-1 text-text-dim text-xs font-mono">
        <span>7d ago</span>
        <span>today</span>
      </div>
    </div>
  )
}

export default function Habits() {
  const { user, habits, setHabits, today, loadHabits } = useApp()
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [frequency, setFrequency] = useState('daily')
  const [icon, setIcon] = useState('✅')
  const [loading, setLoading] = useState(false)

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setLoading(true)
    const { data, error } = await supabase
      .from('habits')
      .insert({ user_id: user.id, title: title.trim(), frequency, icon, is_active: true })
      .select()
      .single()
    if (!error && data) {
      setHabits(prev => [...prev, { ...data, habit_completions: [] }])
      setTitle('')
      setShowForm(false)
    }
    setLoading(false)
  }

  const handleToggle = async (habitId) => {
    const habit = habits.find(h => h.id === habitId)
    const done = habit.habit_completions?.some(c => c.completed_on === today)

    if (done) {
      const { data: existing } = await supabase
        .from('habit_completions')
        .select('id')
        .eq('habit_id', habitId)
        .eq('completed_on', today)
        .single()
      if (existing) {
        await supabase.from('habit_completions').delete().eq('id', existing.id)
        setHabits(prev => prev.map(h => h.id === habitId
          ? { ...h, habit_completions: h.habit_completions.filter(c => c.completed_on !== today) }
          : h
        ))
      }
    } else {
      const { data } = await supabase
        .from('habit_completions')
        .insert({ habit_id: habitId, user_id: user.id, completed_on: today })
        .select().single()
      if (data) {
        setHabits(prev => prev.map(h => h.id === habitId
          ? { ...h, habit_completions: [...(h.habit_completions || []), data] }
          : h
        ))
      }
    }
  }

  const handleDelete = async (id) => {
    await supabase.from('habits').update({ is_active: false }).eq('id', id)
    setHabits(prev => prev.filter(h => h.id !== id))
  }

  const completedToday = habits.filter(h =>
    h.habit_completions?.some(c => c.completed_on === today)
  ).length

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl font-semibold text-text mb-1">Habits</h1>
          <p className="text-text-muted text-sm">
            {completedToday}/{habits.length} completed today
          </p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2">
          <Plus size={15} /> New Habit
        </button>
      </div>

      {/* Progress bar */}
      {habits.length > 0 && (
        <div className="card p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-text-muted text-xs font-mono">today's progress</span>
            <span className="text-text-muted text-xs font-mono">{Math.round((completedToday / habits.length) * 100)}%</span>
          </div>
          <div className="h-2 bg-bg rounded-full overflow-hidden">
            <div className="h-full bg-sage rounded-full transition-all duration-700"
              style={{ width: `${(completedToday / habits.length) * 100}%` }} />
          </div>
        </div>
      )}

      {/* Add form */}
      {showForm && (
        <form onSubmit={handleAdd} className="card p-5 mb-6 animate-slide-up">
          <h3 className="font-semibold text-text mb-4">New Habit</h3>
          <div className="space-y-4">
            <input value={title} onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Read 20 minutes" className="input" autoFocus />

            <div>
              <label className="text-text-muted text-xs font-mono uppercase tracking-wider mb-2 block">Icon</label>
              <div className="flex gap-2 flex-wrap">
                {HABIT_ICONS.map(i => (
                  <button key={i} type="button" onClick={() => setIcon(i)}
                    className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center transition-all ${
                      icon === i ? 'bg-accent/20 border-2 border-accent' : 'bg-bg-hover border border-bg-border'
                    }`}>
                    {i}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-text-muted text-xs font-mono uppercase tracking-wider mb-2 block">Frequency</label>
              <div className="flex gap-2">
                {FREQUENCIES.map(f => (
                  <button key={f} type="button" onClick={() => setFrequency(f)}
                    className={`tag capitalize transition-all ${
                      frequency === f ? 'bg-sky/10 text-sky border border-sky/20' : 'text-text-muted bg-bg-hover border border-bg-border'
                    }`}>
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button type="submit" disabled={loading || !title.trim()} className="btn-primary flex items-center gap-2">
                {loading ? <Loader size={14} className="animate-spin" /> : <Plus size={14} />}
                Add Habit
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Cancel</button>
            </div>
          </div>
        </form>
      )}

      {/* Habits list */}
      {habits.length === 0 ? (
        <div className="text-center py-16 card">
          <p className="text-4xl mb-3">🔄</p>
          <p className="text-text font-medium mb-1">No habits yet</p>
          <p className="text-text-muted text-sm mb-4">Build consistency with daily habits</p>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            Add Your First Habit
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {habits.map(habit => (
            <HabitCard key={habit.id} habit={habit} today={today}
              onToggle={handleToggle} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  )
}
