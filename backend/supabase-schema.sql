-- Run this in Supabase SQL editor
create table if not exists public.lesson_recaps (
  id text primary key,
  user_id text not null,
  session_id text null,
  topic text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null check (status in ('generating', 'ready', 'failed')),
  error text null,
  summary jsonb not null default '{}'::jsonb,
  video jsonb null,
  generation jsonb null
);

create index if not exists idx_lesson_recaps_user_created
  on public.lesson_recaps(user_id, created_at desc);

-- Server uses service-role key, so RLS can remain off for hackathon speed.
alter table public.lesson_recaps disable row level security;
