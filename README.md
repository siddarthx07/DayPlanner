# DayPlanner

> **Plan tonight. Win tomorrow.**

A full-stack daily task reminder platform with push notifications, habit tracking, time blocking, and end-of-day review. Built with React + Vite + Supabase + Firebase FCM. Deployable to Vercel for **free**.

---

## Features

| Feature | Description |
|---|---|
| **Task Inbox** | Add tasks for tomorrow with priority, tags, duration, deadline, recurrence |
| **Smart Daily Digest** | Morning push notification + email with your day's tasks |
| **Habits Tracker** | Daily/weekly/monthly habits with streaks and 7-day history |
| **Time Blocking** | Drag tasks onto a visual hourly timeline |
| **End-of-Day Review** | Roll incomplete tasks to tomorrow, weekly stats, reflection notes |
| **Reminder Engine** | Smart push notifications via Firebase FCM |
| **PWA** | Install on mobile like a native app |

---

## Tech Stack

| Layer | Technology | Cost |
|---|---|---|
| Frontend | React + Vite + Tailwind CSS | Free |
| Hosting | Vercel | Free |
| Database + Auth | Supabase (PostgreSQL) | Free |
| Scheduled Jobs | Supabase pg_cron + Edge Functions | Free |
| Push Notifications | Firebase FCM | Free |
| Email Digest | Resend | Free (3k/mo) |

**Total monthly cost: $0**

---

## Setup Guide

### 1. Clone & Install

```bash
git clone https://github.com/yourusername/DayPlanner.git
cd DayPlanner
npm install
```

### 2. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) -> Create a new project
2. Go to **SQL Editor** -> paste and run `supabase/migrations/001_initial_schema.sql`
3. Go to **Project Settings -> API** -> copy:
   - `Project URL` -> `VITE_SUPABASE_URL`
   - `anon public` key -> `VITE_SUPABASE_ANON_KEY`
   - `service_role` key -> `SUPABASE_SERVICE_ROLE_KEY` (for Edge Functions)
4. Go to **Authentication -> Settings** -> enable Email auth

#### Enable pg_cron (for scheduled jobs):
1. Go to **Dashboard -> Database -> Extensions**
2. Enable `pg_cron`
3. Run `supabase/cron_setup.sql` in SQL Editor

### 3. Set Up Firebase (Push Notifications)

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Create a new project
3. Add a **Web App** -> copy the config values
4. Go to **Project Settings -> Cloud Messaging** -> copy:
   - `Server key` -> `FIREBASE_SERVER_KEY`
   - Generate a **Web Push VAPID key** -> `VITE_FIREBASE_VAPID_KEY`
5. Update `public/firebase-messaging-sw.js` with your actual Firebase config values

### 4. Set Up Resend (Email Digest)

1. Go to [resend.com](https://resend.com) -> Create account
2. Add and verify your domain
3. Create an API key -> `RESEND_API_KEY`
4. Update the `from` email in `supabase/functions/morning-digest/index.ts`

### 5. Configure Environment Variables

```bash
cp .env.example .env
```

Fill in your `.env`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_FIREBASE_VAPID_KEY=your-vapid-key
```

### 6. Deploy Edge Functions to Supabase

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link to your project
supabase link --project-ref your-project-ref

# Set secrets for Edge Functions
supabase secrets set FIREBASE_SERVER_KEY=your-server-key
supabase secrets set RESEND_API_KEY=your-resend-key

# Deploy all functions
supabase functions deploy morning-digest
supabase functions deploy evening-review
supabase functions deploy task-reminders
```

### 7. Run Locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### 8. Deploy to Vercel

```bash
npm install -g vercel
vercel

```

Add your `.env` variables in **Vercel -> Project -> Settings -> Environment Variables**.

---

## License

MIT - use freely, build something great.
