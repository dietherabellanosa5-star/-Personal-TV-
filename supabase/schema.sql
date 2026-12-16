-- Run this entire file in Supabase Dashboard > SQL Editor.
-- Private per-user data. Row Level Security is enabled on every user table.

create table if not exists public.projects (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  prompt text not null,
  format text not null,
  duration text not null,
  status text not null default 'Draft' check (status in ('Draft', 'Queued')),
  created_at timestamptz not null default now()
);
alter table public.projects enable row level security;
drop policy if exists "Users manage their own projects" on public.projects;
create policy "Users manage their own projects" on public.projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.media_files (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  storage_path text not null unique,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.media_files enable row level security;
drop policy if exists "Users manage their own media metadata" on public.media_files;
create policy "Users manage their own media metadata" on public.media_files
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.social_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  brand jsonb not null default '{}'::jsonb,
  drafts jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.social_workspaces enable row level security;
drop policy if exists "Users manage their own social workspace" on public.social_workspaces;
create policy "Users manage their own social workspace" on public.social_workspaces
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('xtension-files', 'xtension-files', false, 2147483648, null)
on conflict (id) do nothing;
update storage.buckets set public = false, file_size_limit = 2147483648, allowed_mime_types = null where id = 'xtension-files';

drop policy if exists "Users upload into their own storage folder" on storage.objects;
create policy "Users upload into their own storage folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'xtension-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users read their own storage files" on storage.objects;
create policy "Users read their own storage files" on storage.objects
  for select to authenticated
  using (bucket_id = 'xtension-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users update their own storage files" on storage.objects;
create policy "Users update their own storage files" on storage.objects
  for update to authenticated
  using (bucket_id = 'xtension-files' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'xtension-files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users delete their own storage files" on storage.objects;
create policy "Users delete their own storage files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'xtension-files' and (storage.foldername(name))[1] = auth.uid()::text);

-- Explicit API privileges are required for tables created through SQL Editor.
-- RLS policies above still restrict each signed-in user to their own rows.
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.projects to authenticated;
grant select, insert, update, delete on table public.media_files to authenticated;
grant select, insert, update, delete on table public.social_workspaces to authenticated;
