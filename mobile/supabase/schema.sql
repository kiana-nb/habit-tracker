-- One row per user holding their whole habit-tracker data; the app merges and replaces it as a unit.
create table if not exists public.user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;

-- New projects do not give signed-in users access to new tables by themselves; the policies below then narrow it to their own row.
grant select, insert, update, delete on public.user_data to authenticated;

-- Each user can read and write only their own row.
create policy "own row: select" on public.user_data for select using (auth.uid() = user_id);
create policy "own row: insert" on public.user_data for insert with check (auth.uid() = user_id);
create policy "own row: update" on public.user_data for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own row: delete" on public.user_data for delete using (auth.uid() = user_id);

-- updated_at is set by the server on every change, so two devices cannot disagree about its order.
create or replace function public.touch_user_data() returns trigger language plpgsql as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists touch_user_data on public.user_data;
create trigger touch_user_data before insert or update on public.user_data
  for each row execute function public.touch_user_data();

-- Lets other devices hear about a change straight away.
alter publication supabase_realtime add table public.user_data;
