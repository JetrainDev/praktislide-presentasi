-- Jalankan seluruh SQL ini di Supabase SQL Editor.
create table if not exists public.projects (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Presentasi tanpa judul',
  data jsonb not null default '{"slides":[]}'::jsonb,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);
create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  storage_path text not null,
  public_url text not null,
  created_at timestamptz not null default now()
);
alter table public.projects enable row level security;
alter table public.assets enable row level security;
drop policy if exists "project owner all" on public.projects;
create policy "project owner all" on public.projects for all to authenticated
using (auth.uid()=owner_id) with check (auth.uid()=owner_id);
drop policy if exists "public projects readable" on public.projects;
create policy "public projects readable" on public.projects for select to anon, authenticated using (is_public=true);
drop policy if exists "asset owner all" on public.assets;
create policy "asset owner all" on public.assets for all to authenticated
using (auth.uid()=owner_id) with check (auth.uid()=owner_id);
insert into storage.buckets(id,name,public) values('praktislide-assets','praktislide-assets',true)
on conflict(id) do nothing;
drop policy if exists "asset upload own folder" on storage.objects;
create policy "asset upload own folder" on storage.objects for insert to authenticated
with check (bucket_id='praktislide-assets' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "asset update own folder" on storage.objects;
create policy "asset update own folder" on storage.objects for update to authenticated
using (bucket_id='praktislide-assets' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "asset delete own folder" on storage.objects;
create policy "asset delete own folder" on storage.objects for delete to authenticated
using (bucket_id='praktislide-assets' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "asset public read" on storage.objects;
create policy "asset public read" on storage.objects for select to anon,authenticated using(bucket_id='praktislide-assets');
