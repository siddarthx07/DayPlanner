import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Check your .env file.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// ─── Auth helpers ─────────────────────────────────────────────────────────────
export const signUp = (email, password) =>
  supabase.auth.signUp({ email, password })

export const signIn = (email, password) =>
  supabase.auth.signInWithPassword({ email, password })

export const signOut = () => supabase.auth.signOut()

export const getUser = () => supabase.auth.getUser()

// ─── Task helpers ─────────────────────────────────────────────────────────────
export const getTasks = async (userId, date) => {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .eq('scheduled_for', date)
    .order('priority_order', { ascending: true })
  if (error) throw error
  return data
}

export const createTask = async (task) => {
  const { data, error } = await supabase
    .from('tasks')
    .insert(task)
    .select()
    .single()
  if (error) throw error
  return data
}

export const updateTask = async (id, updates) => {
  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export const deleteTask = async (id) => {
  const { error } = await supabase.from('tasks').delete().eq('id', id)
  if (error) throw error
}

// ─── Habit helpers ────────────────────────────────────────────────────────────
export const getHabits = async (userId) => {
  const { data, error } = await supabase
    .from('habits')
    .select('*, habit_completions(*)')
    .eq('user_id', userId)
    .eq('is_active', true)
  if (error) throw error
  return data
}

export const createHabit = async (habit) => {
  const { data, error } = await supabase
    .from('habits')
    .insert(habit)
    .select()
    .single()
  if (error) throw error
  return data
}

export const toggleHabitCompletion = async (habitId, userId, date) => {
  // Check if already completed
  const { data: existing } = await supabase
    .from('habit_completions')
    .select('id')
    .eq('habit_id', habitId)
    .eq('completed_on', date)
    .single()

  if (existing) {
    const { error } = await supabase
      .from('habit_completions')
      .delete()
      .eq('id', existing.id)
    if (error) throw error
    return false
  } else {
    const { error } = await supabase
      .from('habit_completions')
      .insert({ habit_id: habitId, user_id: userId, completed_on: date })
    if (error) throw error
    return true
  }
}

// ─── Token helpers ────────────────────────────────────────────────────────────
export const saveUserToken = async (userId, fcmToken) => {
  const { error } = await supabase
    .from('user_tokens')
    .upsert({ user_id: userId, fcm_token: fcmToken, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' })
  if (error) throw error
}

// ─── User settings helpers ────────────────────────────────────────────────────
export const getUserSettings = async (userId) => {
  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .single()
  if (error && error.code !== 'PGRST116') throw error
  return data
}

export const upsertUserSettings = async (userId, settings) => {
  const { data, error } = await supabase
    .from('user_settings')
    .upsert({ user_id: userId, ...settings })
    .select()
    .single()
  if (error) throw error
  return data
}
