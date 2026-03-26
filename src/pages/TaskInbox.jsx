import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'
import { format, addDays } from 'date-fns'
import {
  Plus, Trash2, Check, ChevronDown, Tag, Clock, Calendar,
  Loader, GripVertical, RotateCcw
} from 'lucide-react'

const PRIORITIES = ['high', 'medium', 'low']
const TAGS = ['Work', 'Personal', 'Health', 'Finance', 'Learning', 'Home']
const RECURRENCES = ['none', 'daily', 'weekly', 'monthly']

function TaskForm({ onAdd, defaultDate, viewDate, today, tomorrow }) {
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState('medium')
  const [tags, setTags] = useState([])
  const [duration, setDuration] = useState('')
  const [deadline, setDeadline] = useState('')
  const [recurrence, setRecurrence] = useState('none')
  const [expanded, setExpanded] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setLoading(true)
    await onAdd({
      title: title.trim(),
      priority,
      tags,
      duration_mins: duration ? parseInt(duration) : null,
      deadline: deadline || null,
      recurrence,
    })
    setTitle('')
    setDuration('')
    setDeadline('')
    setTags([])
    setExpanded(false)
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="card p-5 mb-6">
      <div className="flex gap-3">
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          onFocus={() => setExpanded(true)}
          placeholder={
            viewDate === today
              ? 'Add a task for today...'
              : viewDate === tomorrow
                ? 'Add a task for tomorrow...'
                : `Add a task for ${format(new Date(viewDate + 'T12:00:00'), 'EEE MMM d')}...`
          }
          className="input flex-1"
        />
        <button type="submit" disabled={loading || !title.trim()} className="btn-primary flex items-center gap-2 shrink-0">
          {loading ? <Loader size={15} className="animate-spin" /> : <Plus size={15} />}
          <span className="hidden sm:inline">Add</span>
        </button>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-bg-border space-y-4 animate-slide-up">
          {/* Priority */}
          <div>
            <label className="text-text-muted text-xs font-mono uppercase tracking-wider mb-2 block">Priority</label>
            <div className="flex gap-2">
              {PRIORITIES.map(p => (
                <button key={p} type="button" onClick={() => setPriority(p)}
                  className={`tag capitalize transition-all ${
                    priority === p
                      ? p === 'high' ? 'priority-high' : p === 'medium' ? 'priority-medium' : 'priority-low'
                      : 'text-text-muted bg-bg-hover border border-bg-border'
                  }`}>
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="text-text-muted text-xs font-mono uppercase tracking-wider mb-2 block">Tags</label>
            <div className="flex flex-wrap gap-2">
              {TAGS.map(t => (
                <button key={t} type="button"
                  onClick={() => setTags(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])}
                  className={`tag transition-all ${
                    tags.includes(t) ? 'bg-accent/10 text-accent border border-accent/20' : 'text-text-muted bg-bg-hover border border-bg-border'
                  }`}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Duration */}
            <div>
              <label className="text-text-muted text-xs font-mono uppercase tracking-wider mb-2 block">
                <Clock size={11} className="inline mr-1" />Duration (mins)
              </label>
              <input type="number" value={duration} onChange={e => setDuration(e.target.value)}
                placeholder="e.g. 30" min="1" max="480" className="input" />
            </div>

            {/* Deadline */}
            <div>
              <label className="text-text-muted text-xs font-mono uppercase tracking-wider mb-2 block">
                <Calendar size={11} className="inline mr-1" />Deadline
              </label>
              <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)}
                min={defaultDate} className="input" />
            </div>
          </div>

          {/* Recurrence */}
          <div>
            <label className="text-text-muted text-xs font-mono uppercase tracking-wider mb-2 block">
              <RotateCcw size={11} className="inline mr-1" />Recurrence
            </label>
            <div className="flex gap-2">
              {RECURRENCES.map(r => (
                <button key={r} type="button" onClick={() => setRecurrence(r)}
                  className={`tag capitalize transition-all ${
                    recurrence === r ? 'bg-sky/10 text-sky border border-sky/20' : 'text-text-muted bg-bg-hover border border-bg-border'
                  }`}>
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </form>
  )
}

function TaskItem({ task, onUpdate, onDelete }) {
  const [updating, setUpdating] = useState(false)

  const toggleDone = async () => {
    setUpdating(true)
    await onUpdate(task.id, { status: task.status === 'done' ? 'pending' : 'done' })
    setUpdating(false)
  }

  return (
    <div className={`card p-4 flex items-start gap-3 transition-opacity animate-fade-in ${
      task.status === 'done' ? 'opacity-50' : ''
    }`}>
      <button onClick={toggleDone} disabled={updating}
        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-all ${
          task.status === 'done' ? 'bg-sage border-sage' : 'border-bg-border hover:border-sage'
        }`}>
        {updating
          ? <Loader size={11} className="animate-spin text-text-muted" />
          : task.status === 'done' && <Check size={11} color="#0f1117" strokeWidth={2.5} />
        }
      </button>

      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${task.status === 'done' ? 'line-through text-text-muted' : 'text-text'}`}>
          {task.title}
        </p>
        <div className="flex flex-wrap items-center gap-2 mt-1.5">
          <span className={`tag text-xs ${
            task.priority === 'high' ? 'priority-high' :
            task.priority === 'medium' ? 'priority-medium' : 'priority-low'
          }`}>
            {task.priority}
          </span>
          {task.tags?.map(t => (
            <span key={t} className="tag text-xs bg-bg-hover text-text-muted border border-bg-border">{t}</span>
          ))}
          {task.duration_mins && (
            <span className="text-text-dim text-xs font-mono flex items-center gap-1">
              <Clock size={10} />{task.duration_mins}m
            </span>
          )}
          {task.deadline && (
            <span className="text-text-dim text-xs font-mono flex items-center gap-1">
              <Calendar size={10} />{format(new Date(task.deadline), 'MMM d')}
            </span>
          )}
          {task.recurrence !== 'none' && (
            <span className="tag text-xs bg-sky/10 text-sky border border-sky/20">
              <RotateCcw size={9} className="inline mr-1" />{task.recurrence}
            </span>
          )}
        </div>
      </div>

      <button onClick={() => onDelete(task.id)}
        className="text-text-dim hover:text-coral transition-colors shrink-0 p-1">
        <Trash2 size={14} />
      </button>
    </div>
  )
}

export default function TaskInbox() {
  const { user, tasks, setTasks, tomorrow, today } = useApp()
  const [viewDate, setViewDate] = useState(tomorrow)
  const [loading, setLoading] = useState(false)

  const filteredTasks = tasks.filter(t => t.scheduled_for === viewDate)
  const pending = filteredTasks.filter(t => t.status !== 'done')
  const done = filteredTasks.filter(t => t.status === 'done')

  const loadTasks = async (date) => {
    setLoading(true)
    const { data } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', user.id)
      .eq('scheduled_for', date)
      .order('created_at', { ascending: true })
    setTasks(prev => {
      const others = prev.filter(t => t.scheduled_for !== date)
      return [...others, ...(data || [])]
    })
    setLoading(false)
  }

  useEffect(() => { loadTasks(viewDate) }, [viewDate])

  const handleAdd = async (taskData) => {
    const { data, error } = await supabase
      .from('tasks')
      .insert({
        user_id: user.id,
        scheduled_for: viewDate,
        status: 'pending',
        priority_order: filteredTasks.length,
        ...taskData
      })
      .select()
      .single()
    if (!error && data) {
      setTasks(prev => [...prev, data])
    }
  }

  const handleUpdate = async (id, updates) => {
    const { data } = await supabase.from('tasks').update(updates).eq('id', id).select().single()
    if (data) setTasks(prev => prev.map(t => t.id === id ? data : t))
  }

  const handleDelete = async (id) => {
    await supabase.from('tasks').delete().eq('id', id)
    setTasks(prev => prev.filter(t => t.id !== id))
  }

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-semibold text-text mb-1">Task Inbox</h1>
        <p className="text-text-muted text-sm">Plan your tasks. Prioritize your day.</p>
      </div>

      {/* Date switcher */}
      <div className="flex gap-2 mb-6">
        {[
          { label: 'Today', date: today },
          { label: 'Tomorrow', date: tomorrow },
          { label: format(addDays(new Date(), 2), 'EEE d'), date: format(addDays(new Date(), 2), 'yyyy-MM-dd') },
        ].map(({ label, date }) => (
          <button key={date} onClick={() => setViewDate(date)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              viewDate === date ? 'bg-accent text-bg' : 'bg-bg-card text-text-muted border border-bg-border hover:text-text'
            }`}>
            {label}
          </button>
        ))}
      </div>

      <TaskForm onAdd={handleAdd} defaultDate={viewDate} viewDate={viewDate} today={today} tomorrow={tomorrow} />

      {loading ? (
        <div className="text-center py-12">
          <Loader size={20} className="animate-spin text-text-muted mx-auto" />
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="text-center py-16 card">
          <p className="text-4xl mb-3">📋</p>
          <p className="text-text font-medium mb-1">No tasks yet</p>
          <p className="text-text-muted text-sm">Add your first task for {viewDate === tomorrow ? 'tomorrow' : viewDate === today ? 'today' : 'this day'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Pending */}
          {pending.length > 0 && (
            <div className="space-y-2">
              <p className="text-text-muted text-xs font-mono uppercase tracking-wider px-1">
                Pending ({pending.length})
              </p>
              {pending.map(task => (
                <TaskItem key={task.id} task={task} onUpdate={handleUpdate} onDelete={handleDelete} />
              ))}
            </div>
          )}

          {/* Done */}
          {done.length > 0 && (
            <div className="space-y-2 mt-4">
              <p className="text-text-muted text-xs font-mono uppercase tracking-wider px-1">
                Completed ({done.length})
              </p>
              {done.map(task => (
                <TaskItem key={task.id} task={task} onUpdate={handleUpdate} onDelete={handleDelete} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
