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


-- Xtension production pipeline records.
-- Jobs are separate from saved briefs; a job is not marked complete until a rendered MP4 exists.
create table if not exists public.production_jobs (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  prompt text not null,
  format text not null,
  duration text not null,
  status text not null default 'queued'
    check (status in ('queued','planning','generating_scenes','generating_audio','assembling','rendering','quality_check','repairing','completed','blocked_configuration','failed','cancelled')),
  progress integer not null default 0 check (progress between 0 and 100),
  provider text,
  provider_job_id text,
  output_media_id uuid references public.media_files(id) on delete set null,
  error_message text,
  quality_report jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);
alter table public.production_jobs enable row level security;
drop policy if exists "Users manage their own production jobs" on public.production_jobs;
create policy "Users manage their own production jobs" on public.production_jobs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on table public.production_jobs to authenticated;

create index if not exists production_jobs_user_created_idx
  on public.production_jobs (user_id, created_at desc);

create table if not exists public.production_assets (
  id uuid primary key,
  job_id uuid not null references public.production_jobs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  asset_type text not null check (asset_type in ('script','storyboard','image','video_clip','narration','music','caption','render','qc_report')),
  scene_number integer,
  storage_path text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.production_assets enable row level security;
drop policy if exists "Users manage their own production assets" on public.production_assets;
create policy "Users manage their own production assets" on public.production_assets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on table public.production_assets to authenticated;
create index if not exists production_assets_job_idx on public.production_assets (job_id, created_at);
