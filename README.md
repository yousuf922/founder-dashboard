# Founder Dashboard 1.2

A private personal operating system for tasks, calendar events, LinkedIn writing, daily reflection, streaks, and weekly reviews.

## Run locally

```bash
npm install
npm run dev
```

Without Supabase configuration, the dashboard works immediately and persists everything in browser storage.

## Connect Supabase cloud sync

1. Create a new project at [Supabase](https://supabase.com).
2. Open the project SQL editor and run [`supabase/schema.sql`](supabase/schema.sql).
3. In **Authentication → Providers**, keep Email enabled. Choose whether email confirmation is required.
4. Copy `.env.example` to `.env.local`.
5. Add the project URL and public anon key:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

6. Restart `npm run dev`.

The login/sign-up screen will appear automatically. Every table has Row Level Security policies that limit rows to the authenticated owner. On the first login, existing local browser data is uploaded automatically when the cloud account has no dashboard data. Local storage remains the offline fallback.

Never place a Supabase service-role key in this frontend project. Use only the public anon key with Row Level Security enabled.

## Claude reflections

Open **Settings → AI Settings**, choose a Claude model, and save your own API key. The default is `claude-haiku-4-5` for low-cost chat and summaries.

- The key is hidden after saving.
- The key stays in that browser and is deliberately excluded from Supabase sync.
- Only the minimal activity summary shown in the chat is sent to Claude.
- If Claude is unavailable or no key is configured, the built-in summary works automatically.

For a production deployment, the safest architecture is to proxy Claude requests through a small server or Supabase Edge Function so the API key never lives in browser storage.

## Data tables

The schema creates `profiles`, `task_folders`, `tasks`, `calendar_events`, `linkedin_posts`, `daily_activity`, `reflections`, `streaks`, `weekly_reviews`, and `settings`, all protected by Row Level Security.
