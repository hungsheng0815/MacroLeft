-- Run once in the Supabase SQL Editor to create the member data table.
create table if not exists public.macroleft_member_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{"profile":null,"logs":{},"weights":{}}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.macroleft_member_data enable row level security;
grant select, insert, update on public.macroleft_member_data to authenticated;

create policy "Members can read their own data"
  on public.macroleft_member_data for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Members can create their own data"
  on public.macroleft_member_data for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Members can update their own data"
  on public.macroleft_member_data for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Private username mapping used only by the member-auth Edge Function.
create table if not exists public.macroleft_member_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  username_norm text not null unique,
  auth_email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.macroleft_member_accounts enable row level security;
revoke all on public.macroleft_member_accounts from public, anon, authenticated;
grant all on public.macroleft_member_accounts to service_role;
