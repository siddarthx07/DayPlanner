import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'
import { format, addDays } from 'date-fns'
import { Clock, Plus, X, GripVertical } from 'lucide-react'

const HOURS = Array.from({ length: 16 }, (_, i) => i + 6) // 6am - 10pm

function TimeSlot({ hour, blocks, onDrop, onRemove }) {
  const [dragOver, setDragOver] = useState(false)
  const label = `${hour > 12 ? hour - 12 : hour}:00 ${hour >= 12 ? 'PM' : 'AM'}`

  return (
    <div
      className={`flex gap-3 min-h-[52px] transition-all ${dragOver ? 'bg-accent/5 rounded-xl' : ''}`}
      onDragOver={e => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={e => {
        e.preventDefault()
        setDragOver(false)
        const taskId = e.dataTransfer.getData('taskId')
        if (taskId) onDrop(taskId, hour)
      }}
    >
      {/* Time label */}
      <div className="w-16 pt-3 shrink-0 text-right">
        <span className="text-text-dim text-xs font-mono">{label}</span>
      </div>

      {/* Divider + content */}
      <div className="flex-1 border-t border-bg-border pt-3 pb-1">
        {blocks.map(block => (
          <div key={block.id}
            className={`mb-2 flex items-center gap-2 px-3 py-2 rounded-xl border text-sm ${
              block.priority === 'high' ? 'bg-coral/10 border-coral/20 text-coral' :
              block.priority === 'medium' ? 'bg-accent/10 border-accent/20 text-accent' :
              'bg-sage/10 border-sage/20 text-sage'
            }`}>
            <GripVertical size={13} className="shrink-0 opacity-50" />
            <span className="flex-1 truncate text-text">{block.title}</span>
            {block.duration_mins && (
              <span className="text-text-muted text-xs font-mono shrink-0">{block.duration_mins}m</span>
            )}
            <button onClick={() => onRemove(block.id)}
              className="text-text-dim hover:text-coral transition-colors shrink-0">
              <X size={12} />
            </button>
          </div>
        ))}
        {dragOver && blocks.length === 0 && (
          <div className="border-2 border-dashed border-accent/30 rounded-xl px-3 py-2 text-accent/50 text-xs font-mono text-center">
            drop here
          </div>
        )}
      </div>
    </div>
  )
}

export default function TimeBlock() {
  const { user, tasks, tomorrow } = useApp()
  const [blocks, setBlocks] = useState({}) // { hour: [task, ...] }
  const [unscheduled, setUnscheduled] = useState([])
  const [viewDate, setViewDate] = useState(tomorrow)

  const tomorrowTasks = tasks.filter(t => t.scheduled_for === viewDate)

  useEffect(() => {
    // Load existing time blocks from DB
    const loadBlocks = async () => {
      const { data } = await supabase
        .from('time_blocks')
        .select('*, tasks(*)')
        .eq('user_id', user.id)
        .eq('block_date', viewDate)
      
      const grouped = {}
      const scheduledIds = new Set()
      
      if (data) {
        data.forEach(b => {
          const h = b.hour_slot
          if (!grouped[h]) grouped[h] = []
          if (b.tasks) {
            grouped[h].push({ ...b.tasks, blockId: b.id })
            scheduledIds.add(b.task_id)
          }
        })
      }
      setBlocks(grouped)
      setUnscheduled(tomorrowTasks.filter(t => !scheduledIds.has(t.id)))
    }
    loadBlocks()
  }, [viewDate, tasks])

  const handleDrop = async (taskId, hour) => {
    // Remove from previous slot if exists
    const { error } = await supabase
      .from('time_blocks')
      .upsert({ user_id: user.id, task_id: taskId, block_date: viewDate, hour_slot: hour },
        { onConflict: 'user_id,task_id,block_date' })
    
    if (!error) {
      const task = tomorrowTasks.find(t => t.id === taskId) ||
        Object.values(blocks).flat().find(t => t.id === taskId)
      if (!task) return

      setBlocks(prev => {
        const updated = { ...prev }
        // Remove from old slot
        Object.keys(updated).forEach(h => {
          updated[h] = updated[h].filter(t => t.id !== taskId)
        })
        // Add to new slot
        if (!updated[hour]) updated[hour] = []
        updated[hour] = [...updated[hour], task]
        return updated
      })
      setUnscheduled(prev => prev.filter(t => t.id !== taskId))
    }
  }

  const handleRemove = async (taskId) => {
    await supabase
      .from('time_blocks')
      .delete()
      .eq('task_id', taskId)
      .eq('block_date', viewDate)

    const task = Object.values(blocks).flat().find(t => t.id === taskId)
    setBlocks(prev => {
      const updated = { ...prev }
      Object.keys(updated).forEach(h => {
        updated[h] = updated[h].filter(t => t.id !== taskId)
      })
      return updated
    })
    if (task) setUnscheduled(prev => [...prev, task])
  }

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-text mb-1">Time Block</h1>
        <p className="text-text-muted text-sm">Drag tasks onto your timeline to schedule your day.</p>
      </div>

      {/* Date switcher */}
      <div className="flex gap-2 mb-6">
        {[
          { label: 'Today', date: format(new Date(), 'yyyy-MM-dd') },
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

      <div className="grid md:grid-cols-[1fr_220px] gap-6">
        {/* Timeline */}
        <div className="card p-4 space-y-0">
          {HOURS.map(hour => (
            <TimeSlot
              key={hour}
              hour={hour}
              blocks={blocks[hour] || []}
              onDrop={handleDrop}
              onRemove={handleRemove}
            />
          ))}
        </div>

        {/* Unscheduled tasks panel */}
        <div>
          <div className="card p-4 sticky top-4">
            <p className="text-text-muted text-xs font-mono uppercase tracking-wider mb-3">
              Unscheduled ({unscheduled.length})
            </p>
            {unscheduled.length === 0 ? (
              <p className="text-text-dim text-xs font-mono text-center py-6">
                all tasks scheduled! 🎉
              </p>
            ) : (
              <div className="space-y-2">
                {unscheduled.map(task => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={e => e.dataTransfer.setData('taskId', task.id)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-bg border border-bg-border
                      cursor-grab active:cursor-grabbing hover:border-accent/40 transition-all group"
                  >
                    <GripVertical size={13} className="text-text-dim group-hover:text-accent transition-colors shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-text text-xs font-medium truncate">{task.title}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className={`text-xs font-mono ${
                          task.priority === 'high' ? 'text-coral' :
                          task.priority === 'medium' ? 'text-accent' : 'text-sage'
                        }`}>{task.priority}</span>
                        {task.duration_mins && (
                          <span className="text-text-dim text-xs font-mono">· {task.duration_mins}m</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-text-dim text-xs font-mono mt-4 text-center">
              drag tasks to the timeline →
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
