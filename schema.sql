-- Supabase project "masar": one table of private documents per user.
create table public.docs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 40),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.docs enable row level security;
create policy "own rows select" on public.docs for select to authenticated using (user_id = (select auth.uid()));
create policy "own rows insert" on public.docs for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own rows update" on public.docs for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows delete" on public.docs for delete to authenticated using (user_id = (select auth.uid()));
-- Only the first account can sign up (the owner); it is confirmed on creation.
-- Document ids: "settings", "fin", "dYYYY-MM-DD" (day), "mYYYY-MM" (money month), "wYYYY-MM-DD" (week review).
