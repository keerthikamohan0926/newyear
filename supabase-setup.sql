-- Run this once in Supabase: SQL Editor > New query > paste > Run.

create table if not exists memories (
  id uuid primary key default gen_random_uuid(),
  year int not null,
  month int not null,
  photo_url text not null,
  caption text default '',
  created_at timestamptz default now()
);

create table if not exists songs (
  id uuid primary key default gen_random_uuid(),
  year int not null,
  url text not null,
  title text default '',
  created_at timestamptz default now()
);

create table if not exists letters (
  id text primary key,
  year int not null,
  who text not null,
  body text default '',
  updated_at timestamptz default now()
);

create table if not exists board_items (
  id uuid primary key default gen_random_uuid(),
  year int not null,
  kind text not null,
  x real default 40,
  y real default 80,
  w real default 190,
  rot real default 0,
  z int default 1,
  text text default '',
  color text default '',
  url text default '',
  created_at timestamptz default now()
);

alter table memories enable row level security;
alter table songs enable row level security;
alter table letters enable row level security;
alter table board_items enable row level security;

drop policy if exists "ny open" on memories;
drop policy if exists "ny open" on songs;
drop policy if exists "ny open" on letters;
drop policy if exists "ny open" on board_items;
create policy "ny open" on memories for all to anon using (true) with check (true);
create policy "ny open" on songs for all to anon using (true) with check (true);
create policy "ny open" on letters for all to anon using (true) with check (true);
create policy "ny open" on board_items for all to anon using (true) with check (true);

-- Photo storage bucket (public read, anonymous upload)
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
  on conflict (id) do nothing;
drop policy if exists "ny photos read" on storage.objects;
drop policy if exists "ny photos upload" on storage.objects;
create policy "ny photos read" on storage.objects for select to anon using (bucket_id = 'photos');
create policy "ny photos upload" on storage.objects for insert to anon with check (bucket_id = 'photos');

-- Live updates
alter publication supabase_realtime add table memories, songs, letters, board_items;
