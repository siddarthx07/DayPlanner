// supabase/functions/task-reminders/index.ts
// Runs every 15 minutes via cron, sends reminders before scheduled tasks

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

const FIREBASE_SERVER_KEY = Deno.env.get('FIREBASE_SERVER_KEY')!

async function sendPushNotification(token: string, title: string, body: string) {
  await fetch('https://fcm.googleapis.com/fcm/send', {
    method: 'POST',
    headers: {
      Authorization: `key=${FIREBASE_SERVER_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: token,
      notification: { title, body },
      data: { tag: 'task-reminder' },
    }),
  })
}

Deno.serve(async (_req) => {
  const now = new Date()
  const today = now.toISOString().split('T')[0]

  // Get all user settings for reminder_before_mins
  const { data: settingsRows } = await supabase
    .from('user_settings')
    .select('user_id, reminder_before_mins, push_notifications')
    .eq('push_notifications', true)

  if (!settingsRows?.length) {
    return new Response(JSON.stringify({ message: 'No users' }), { status: 200 })
  }

  let sent = 0

  for (const settings of settingsRows) {
    const reminderMins = settings.reminder_before_mins || 30

    // Calculate target window: tasks with deadline time within next (reminderMins) mins
    const windowEnd = new Date(now.getTime() + reminderMins * 60000)
    const windowStart = new Date(now.getTime() + (reminderMins - 15) * 60000)

    // Find tasks scheduled for today that are pending and have a time set
    // (Tasks with deadline time in window)
    const { data: tasks } = await supabase
      .from('tasks')
      .select('id, title, priority')
      .eq('user_id', settings.user_id)
      .eq('scheduled_for', today)
      .eq('status', 'pending')

    if (!tasks?.length) continue

    // Get FCM token
    const { data: tokenRow } = await supabase
      .from('user_tokens')
      .select('fcm_token')
      .eq('user_id', settings.user_id)
      .single()

    if (!tokenRow?.fcm_token) continue

    // For high priority tasks, send a batch reminder
    const highPriorityPending = tasks.filter(t => t.priority === 'high')
    if (highPriorityPending.length > 0 && now.getHours() === 9 && now.getMinutes() < 15) {
      await sendPushNotification(
        tokenRow.fcm_token,
        `⚡ ${highPriorityPending.length} high-priority task${highPriorityPending.length > 1 ? 's' : ''} today`,
        highPriorityPending.slice(0, 3).map(t => `• ${t.title}`).join('\n')
      )
      sent++
    }
  }

  return new Response(
    JSON.stringify({ message: `Sent ${sent} task reminders` }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  )
})
