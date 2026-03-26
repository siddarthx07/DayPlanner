import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { requestNotificationPermission, onForegroundMessage } from '../lib/firebase'
import { format } from 'date-fns'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tasks, setTasks] = useState([])
  const [habits, setHabits] = useState([])
  const [notification, setNotification] = useState(null)
  const today = format(new Date(), 'yyyy-MM-dd')
  const tomorrow = format(new Date(Date.now() + 86400000), 'yyyy-MM-dd')

  // ─── Auth listener ──────────────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  // ─── FCM foreground messages ────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return
    const unsubscribe = onForegroundMessage((payload) => {
      setNotification({
        title: payload.notification?.title,
        body: payload.notification?.body,
      })
      setTimeout(() => setNotification(null), 5000)
    })
    return unsubscribe
  }, [user])

  // ─── Request notification permission after login ────────────────────────────
  useEffect(() => {
    if (user && 'Notification' in window) {
      requestNotificationPermission(user.id)
    }
  }, [user])

  // ─── Load tasks (today + tomorrow) so Dashboard stats/lists stay in sync ───
  const loadTasks = async () => {
    if (!user) return
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', user.id)
      .in('scheduled_for', [today, tomorrow])
      .order('priority_order', { ascending: true })
    if (!error) setTasks(data || [])
  }

  // ─── Load habits ─────────────────────────────────────────────────────────────
  const loadHabits = async () => {
    if (!user) return
    const { data, error } = await supabase
      .from('habits')
      .select(`*, habit_completions(id, completed_on)`)
      .eq('user_id', user.id)
      .eq('is_active', true)
    if (!error) setHabits(data || [])
  }

  useEffect(() => {
    if (user) {
      loadTasks()
      loadHabits()
    }
  }, [user])

  return (
    <AppContext.Provider value={{
      user, loading, tasks, setTasks, habits, setHabits,
      loadTasks, loadHabits, today, tomorrow, notification
    }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
