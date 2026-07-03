-- Founder Dashboard 1.2 — run once in the Supabase SQL editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text default 'Yousuf', updated_at timestamptz default now()
);

do $$
declare t text;
begin
  foreach t in array array['task_folders','tasks','calendar_events','linkedin_posts','daily_activity','reflections','streaks','weekly_reviews'] loop
    execute format('create table if not exists public.%I (id text primary key, user_id uuid not null references auth.users(id) on delete cascade, payload jsonb not null default ''{}''::jsonb, updated_at timestamptz default now())', t);
    execute format('create index if not exists %I on public.%I(user_id)', t || '_user_idx', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Users own rows" on public.%I', t);
    execute format('create policy "Users own rows" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

create table if not exists public.settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb, updated_at timestamptz default now()
);

alter table public.profiles enable row level security;
alter table public.settings enable row level security;
drop policy if exists "Users own profile" on public.profiles;
create policy "Users own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "Users own settings" on public.settings;
create policy "Users own settings" on public.settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
