// supabase/functions/morning-digest/index.ts
// Runs every morning via pg_cron or Supabase scheduled invocation
// Sends push notifications + optional email with the day's tasks

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

const FIREBASE_SERVER_KEY = Deno.env.get('FIREBASE_SERVER_KEY')!
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!

async function sendPushNotification(token: string, title: string, body: string) {
  const res = await fetch('https://fcm.googleapis.com/fcm/send', {
    method: 'POST',
    headers: {
      Authorization: `key=${FIREBASE_SERVER_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: token,
      notification: { title, body },
      data: { tag: 'morning-digest', click_action: 'FLUTTER_NOTIFICATION_CLICK' },
    }),
  })
  return res.json()
}

async function sendEmail(to: string, subject: string, html: string) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'DayPlanner <digest@yourdomain.com>',
      to,
      subject,
      html,
    }),
  })
  return res.json()
}

Deno.serve(async (_req) => {
  const today = new Date().toISOString().split('T')[0]
  const currentHour = new Date().getUTCHours()

  // Get all users whose digest_time matches current hour (UTC)
  const { data: settingsRows } = await supabase
    .from('user_settings')
    .select('user_id, digest_time, email_digest, push_notifications, timezone')
    .not('digest_time', 'is', null)

  if (!settingsRows?.length) {
    return new Response(JSON.stringify({ message: 'No users to notify' }), { status: 200 })
  }

  let notified = 0

  for (const settings of settingsRows) {
    // Check if digest time matches current hour
    const [digestHour] = settings.digest_time.split(':').map(Number)
    if (digestHour !== currentHour) continue

    // Get today's tasks for this user
    const { data: tasks } = await supabase
      .from('tasks')
      .select('title, priority, duration_mins')
      .eq('user_id', settings.user_id)
      .eq('scheduled_for', today)
      .eq('status', 'pending')
      .order('priority_order', { ascending: true })

    if (!tasks?.length) continue

    const taskSummary = tasks.slice(0, 5).map(t => `• ${t.title}`).join('\n')
    const title = `🌅 Your ${tasks.length} tasks for today`
    const body = taskSummary

    // Send push notification
    if (settings.push_notifications) {
      const { data: tokenRow } = await supabase
        .from('user_tokens')
        .select('fcm_token')
        .eq('user_id', settings.user_id)
        .single()

      if (tokenRow?.fcm_token) {
        await sendPushNotification(tokenRow.fcm_token, title, body)
      }
    }

    // Send email
    if (settings.email_digest) {
      const { data: userRow } = await supabase.auth.admin.getUserById(settings.user_id)
      if (userRow?.user?.email) {
        const html = `
          <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
            <h2 style="color: #f5a623; margin-bottom: 8px;">Good morning! ☀️</h2>
            <p style="color: #666; margin-bottom: 24px;">Here are your ${tasks.length} tasks for today:</p>
            <ul style="padding-left: 20px;">
              ${tasks.map(t => `
                <li style="margin-bottom: 8px; color: #333;">
                  <strong style="color: ${t.priority === 'high' ? '#ff6b6b' : t.priority === 'medium' ? '#f5a623' : '#52c7a0'}">
                    [${t.priority}]
                  </strong>
                  ${t.title}
                  ${t.duration_mins ? `<span style="color: #999; font-size: 12px"> — ${t.duration_mins}m</span>` : ''}
                </li>
              `).join('')}
            </ul>
            <p style="margin-top: 24px; color: #999; font-size: 12px;">
              You've got this. Have a productive day! 💪
            </p>
          </div>
        `
        await sendEmail(userRow.user.email, `📋 Your ${tasks.length} tasks for today`, html)
      }
    }

    notified++
  }

  return new Response(
    JSON.stringify({ message: `Notified ${notified} users`, date: today }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  )
})
