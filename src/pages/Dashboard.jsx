import { useApp } from '../context/AppContext'
import { format } from 'date-fns'
import { CheckSquare, Repeat2, Clock3, TrendingUp, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

function StatCard({ label, value, sub, color = 'accent', icon: Icon }) {
  const colors = {
    accent: 'text-accent bg-accent/10 border-accent/20',
    coral: 'text-coral bg-coral/10 border-coral/20',
    sage: 'text-sage bg-sage/10 border-sage/20',
    sky: 'text-sky bg-sky/10 border-sky/20',
  }
  return (
    <div className="card p-5">
      <div className={`w-9 h-9 rounded-xl border flex items-center justify-center mb-3 ${colors[color]}`}>
        <Icon size={17} />
      </div>
      <p className="text-2xl font-display font-semibold text-text">{value}</p>
      <p className="text-text-muted text-sm mt-0.5">{label}</p>
      {sub && <p className="text-text-dim text-xs font-mono mt-1">{sub}</p>}
    </div>
  )
}

export default function Dashboard() {
  const { tasks, habits, today, tomorrow, user } = useApp()
  const navigate = useNavigate()

  const tomorrowTasks = tasks.filter(t => t.scheduled_for === tomorrow)
  const todayTasks = tasks.filter(t => t.scheduled_for === today)
  const pendingToday = todayTasks.filter(t => t.status === 'pending')
  const pendingTomorrow = tomorrowTasks.filter(t => t.status === 'pending')
  const completedToday = todayTasks.filter(t => t.status === 'done').length
  const highPriority = tomorrowTasks.filter(t => t.priority === 'high').length

  const todayCompletions = habits.filter(h =>
    h.habit_completions?.some(c => c.completed_on === today)
  ).length

  const greeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  }

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <p className="text-text-muted font-mono text-sm mb-1">
          {format(new Date(), 'EEEE, MMMM d')}
        </p>
        <h1 className="font-display text-3xl font-semibold text-text">
          {greeting()}, <span className="text-accent">{user?.email?.split('@')[0]}</span> 👋
        </h1>
        <p className="text-text-muted mt-1">Here's your overview for today and tomorrow.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard icon={CheckSquare} label="Tasks Tomorrow" value={tomorrowTasks.length} color="accent"
          sub={`${highPriority} high priority`} />
        <StatCard icon={CheckSquare} label="Done Today" value={`${completedToday}/${todayTasks.length}`} color="sage"
          sub="today's progress" />
        <StatCard icon={Repeat2} label="Habits Today" value={`${todayCompletions}/${habits.length}`} color="sky"
          sub="completed" />
        <StatCard icon={TrendingUp} label="Streak" value="—" color="coral"
          sub="keep it going!" />
      </div>

      {/* Today's + Tomorrow's task previews */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-lg font-semibold text-text">Today's Tasks</h2>
            <button onClick={() => navigate('/tasks')}
              className="btn-ghost flex items-center gap-1.5 text-xs">
              <Plus size={14} /> Add Task
            </button>
          </div>

          {pendingToday.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-text-dim text-sm font-mono">nothing scheduled for today</p>
              <button onClick={() => navigate('/tasks')} className="btn-primary mt-4 text-xs px-4 py-2">
                Add for Today
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {pendingToday.slice(0, 5).map(task => (
                <div key={task.id} className="flex items-center gap-3 py-2.5 border-b border-bg-border last:border-0">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${
                    task.priority === 'high' ? 'bg-coral' :
                    task.priority === 'medium' ? 'bg-accent' : 'bg-sage'
                  }`} />
                  <span className="text-text text-sm flex-1 truncate">{task.title}</span>
                  {task.duration_mins && (
                    <span className="text-text-dim text-xs font-mono shrink-0">{task.duration_mins}m</span>
                  )}
                </div>
              ))}
              {pendingToday.length > 5 && (
                <p className="text-text-dim text-xs font-mono pt-2">
                  +{pendingToday.length - 5} more tasks
                </p>
              )}
            </div>
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-lg font-semibold text-text">Tomorrow's Tasks</h2>
            <button onClick={() => navigate('/tasks')}
              className="btn-ghost flex items-center gap-1.5 text-xs">
              <Plus size={14} /> Add Task
            </button>
          </div>

          {pendingTomorrow.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-text-dim text-sm font-mono">no tasks planned yet</p>
              <button onClick={() => navigate('/tasks')} className="btn-primary mt-4 text-xs px-4 py-2">
                Plan Your Tomorrow
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {pendingTomorrow.slice(0, 5).map(task => (
                <div key={task.id} className="flex items-center gap-3 py-2.5 border-b border-bg-border last:border-0">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${
                    task.priority === 'high' ? 'bg-coral' :
                    task.priority === 'medium' ? 'bg-accent' : 'bg-sage'
                  }`} />
                  <span className="text-text text-sm flex-1 truncate">{task.title}</span>
                  {task.duration_mins && (
                    <span className="text-text-dim text-xs font-mono shrink-0">{task.duration_mins}m</span>
                  )}
                </div>
              ))}
              {pendingTomorrow.length > 5 && (
                <p className="text-text-dim text-xs font-mono pt-2">
                  +{pendingTomorrow.length - 5} more tasks
                </p>
              )}
            </div>
          )}
        </div>

        {/* Today's habits */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-lg font-semibold text-text">Today's Habits</h2>
            <button onClick={() => navigate('/habits')}
              className="btn-ghost flex items-center gap-1.5 text-xs">
              <Plus size={14} /> Add Habit
            </button>
          </div>

          {habits.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-text-dim text-sm font-mono">no habits tracked yet</p>
              <button onClick={() => navigate('/habits')} className="btn-primary mt-4 text-xs px-4 py-2">
                Start a Habit
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {habits.slice(0, 5).map(habit => {
                const done = habit.habit_completions?.some(c => c.completed_on === today)
                return (
                  <div key={habit.id} className="flex items-center gap-3 py-2.5 border-b border-bg-border last:border-0">
                    <div className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                      done ? 'bg-sage border-sage' : 'border-bg-border'
                    }`}>
                      {done && <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                        <path d="M1 4L3.5 6.5L9 1" stroke="#0f1117" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>}
                    </div>
                    <span className={`text-sm flex-1 ${done ? 'text-text-muted line-through' : 'text-text'}`}>
                      {habit.title}
                    </span>
                    <span className="text-text-dim text-xs font-mono">{habit.frequency}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="mt-6 card p-5">
        <p className="text-text-muted text-xs font-mono uppercase tracking-wider mb-4">Quick Actions</p>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => navigate('/tasks')} className="btn-primary text-xs px-4 py-2">
            📝 Add Task for Tomorrow
          </button>
          <button onClick={() => navigate('/timeblock')} className="btn-ghost text-xs border border-bg-border">
            ⏰ Block My Day
          </button>
          <button onClick={() => navigate('/review')} className="btn-ghost text-xs border border-bg-border">
            🌙 End-of-Day Review
          </button>
        </div>
      </div>
    </div>
  )
}
