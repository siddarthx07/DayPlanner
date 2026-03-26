import { Bell } from 'lucide-react'

export default function NotificationToast({ title, body }) {
  return (
    <div className="fixed top-4 right-4 z-50 animate-slide-up">
      <div className="card px-4 py-3 flex items-start gap-3 max-w-sm shadow-glow border-accent/30">
        <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
          <Bell size={15} className="text-accent" />
        </div>
        <div>
          <p className="text-text text-sm font-semibold">{title}</p>
          <p className="text-text-muted text-xs mt-0.5">{body}</p>
        </div>
      </div>
    </div>
  )
}
