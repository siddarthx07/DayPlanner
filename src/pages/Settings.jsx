import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'
import { requestNotificationPermission } from '../lib/firebase'
import { Bell, Mail, Clock, Check, Loader, Save } from 'lucide-react'

export default function Settings() {
  const { user } = useApp()
  const [settings, setSettings] = useState({
    digest_time: '07:00',
    review_time: '21:00',
    email_digest: false,
    push_notifications: true,
    reminder_before_mins: 30,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [notifStatus, setNotifStatus] = useState('unknown')

  useEffect(() => {
    // Check notification permission
    if ('Notification' in window) {
      setNotifStatus(Notification.permission)
    }

    // Load settings from DB
    const load = async () => {
      const { data } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', user.id)
        .single()
      if (data) setSettings(prev => ({ ...prev, ...data }))
      setLoading(false)
    }
    load()
  }, [])

  const enableNotifications = async () => {
    const token = await requestNotificationPermission(user.id)
    if (token) {
      setNotifStatus('granted')
      setSettings(prev => ({ ...prev, push_notifications: true }))
    } else {
      setNotifStatus(Notification.permission)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    const { error } = await supabase
      .from('user_settings')
      .upsert({ user_id: user.id, ...settings }, { onConflict: 'user_id' })
    setSaving(false)
    if (!error) {
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    }
  }

  const Field = ({ label, sub, children }) => (
    <div className="flex items-start justify-between gap-4 py-4 border-b border-bg-border last:border-0">
      <div>
        <p className="text-text text-sm font-medium">{label}</p>
        {sub && <p className="text-text-muted text-xs mt-0.5">{sub}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )

  const Toggle = ({ value, onChange }) => (
    <button onClick={() => onChange(!value)}
      className={`w-11 h-6 rounded-full transition-all duration-200 relative ${
        value ? 'bg-accent' : 'bg-bg-hover border border-bg-border'
      }`}>
      <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-200 ${
        value ? 'left-[calc(100%-1.375rem)]' : 'left-0.5'
      }`} />
    </button>
  )

  if (loading) return (
    <div className="flex justify-center py-16">
      <Loader size={20} className="animate-spin text-text-muted" />
    </div>
  )

  return (
    <div className="max-w-xl mx-auto animate-fade-in">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-semibold text-text mb-1">Settings</h1>
        <p className="text-text-muted text-sm">Customize your DayPlanner experience.</p>
      </div>

      {/* Notifications */}
      <div className="card p-6 mb-5">
        <h2 className="font-semibold text-text mb-1 flex items-center gap-2">
          <Bell size={16} className="text-accent" /> Notifications
        </h2>
        <p className="text-text-muted text-xs font-mono mb-4">push notifications to your device</p>

        {notifStatus !== 'granted' && (
          <div className="bg-accent/10 border border-accent/20 rounded-xl p-4 mb-4">
            <p className="text-text text-sm mb-3">Enable push notifications to receive daily digests and task reminders on your phone.</p>
            <button onClick={enableNotifications} className="btn-primary text-sm flex items-center gap-2">
              <Bell size={14} /> Enable Notifications
            </button>
          </div>
        )}

        {notifStatus === 'granted' && (
          <div className="flex items-center gap-2 text-sage text-sm mb-4">
            <Check size={14} /> Notifications enabled
          </div>
        )}

        <Field label="Push Notifications" sub="Reminders and alerts on your device">
          <Toggle value={settings.push_notifications && notifStatus === 'granted'}
            onChange={v => {
              if (v && notifStatus !== 'granted') { enableNotifications(); return }
              setSettings(prev => ({ ...prev, push_notifications: v }))
            }} />
        </Field>
      </div>

      {/* Digest */}
      <div className="card p-6 mb-5">
        <h2 className="font-semibold text-text mb-1 flex items-center gap-2">
          <Mail size={16} className="text-sky" /> Daily Digest
        </h2>
        <p className="text-text-muted text-xs font-mono mb-4">morning summary of your day</p>

        <Field label="Email Digest" sub="Receive tasks by email every morning">
          <Toggle value={settings.email_digest}
            onChange={v => setSettings(prev => ({ ...prev, email_digest: v }))} />
        </Field>

        <Field label="Morning Digest Time" sub="When to send your daily task summary">
          <input type="time" value={settings.digest_time}
            onChange={e => setSettings(prev => ({ ...prev, digest_time: e.target.value }))}
            className="input w-32 text-center" />
        </Field>
      </div>

      {/* Reminders */}
      <div className="card p-6 mb-5">
        <h2 className="font-semibold text-text mb-1 flex items-center gap-2">
          <Clock size={16} className="text-coral" /> Reminders
        </h2>
        <p className="text-text-muted text-xs font-mono mb-4">task and review reminders</p>

        <Field label="Remind Before Task" sub="How early to send task reminders">
          <select value={settings.reminder_before_mins}
            onChange={e => setSettings(prev => ({ ...prev, reminder_before_mins: parseInt(e.target.value) }))}
            className="input w-36">
            <option value={10}>10 minutes</option>
            <option value={15}>15 minutes</option>
            <option value={30}>30 minutes</option>
            <option value={60}>1 hour</option>
          </select>
        </Field>

        <Field label="End-of-Day Review" sub="When to prompt your nightly review">
          <input type="time" value={settings.review_time}
            onChange={e => setSettings(prev => ({ ...prev, review_time: e.target.value }))}
            className="input w-32 text-center" />
        </Field>
      </div>

      {/* Timezone */}
      <div className="card p-6 mb-6">
        <h2 className="font-semibold text-text mb-4">Timezone</h2>
        <Field label="Your Timezone" sub={settings.timezone}>
          <select value={settings.timezone}
            onChange={e => setSettings(prev => ({ ...prev, timezone: e.target.value }))}
            className="input w-52 text-sm">
            {Intl.supportedValuesOf('timeZone').map(tz => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
        </Field>
      </div>

      {/* Save */}
      <button onClick={handleSave} disabled={saving}
        className="btn-primary w-full flex items-center justify-center gap-2 py-3">
        {saving
          ? <Loader size={16} className="animate-spin" />
          : saved
          ? <><Check size={16} /> Saved!</>
          : <><Save size={16} /> Save Settings</>
        }
      </button>
    </div>
  )
}
