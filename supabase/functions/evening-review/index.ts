// supabase/functions/evening-review/index.ts
// Sends end-of-day review prompt at user's configured review_time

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
      data: { tag: 'evening-review', url: '/review' },
    }),
  })
}

Deno.serve(async (_req) => {
  const today = new Date().toISOString().split('T')[0]
  const currentHour = new Date().getUTCHours()

  const { data: settingsRows } = await supabase
    .from('user_settings')
    .select('user_id, review_time, push_notifications')
    .eq('push_notifications', true)

  if (!settingsRows?.length) {
    return new Response(JSON.stringify({ message: 'No users' }), { status: 200 })
  }

  let notified = 0

  for (const settings of settingsRows) {
    const [reviewHour] = settings.review_time.split(':').map(Number)
    if (reviewHour !== currentHour) continue

    // Count incomplete tasks for today
    const { count } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', settings.user_id)
      .eq('scheduled_for', today)
      .eq('status', 'pending')

    const { data: tokenRow } = await supabase
      .from('user_tokens')
      .select('fcm_token')
      .eq('user_id', settings.user_id)
      .single()

    if (!tokenRow?.fcm_token) continue

    const title = '🌙 End-of-Day Review'
    const body = count
      ? `You have ${count} incomplete task${count > 1 ? 's' : ''} today. Move them to tomorrow?`
      : "Great job! All tasks done today. Time to plan tomorrow 🎯"

    await sendPushNotification(tokenRow.fcm_token, title, body)
    notified++
  }

  return new Response(
    JSON.stringify({ message: `Review reminders sent to ${notified} users` }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  )
})
