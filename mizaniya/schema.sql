-- Supabase project "masar": private budget documents, one row per document. Already applied (migration budget_docs).
create table public.budget (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 40),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.budget enable row level security;
create policy "budget own select" on public.budget for select to authenticated using (user_id = (select auth.uid()));
create policy "budget own insert" on public.budget for insert to authenticated with check (user_id = (select auth.uid()));
create policy "budget own update" on public.budget for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "budget own delete" on public.budget for delete to authenticated using (user_id = (select auth.uid()));
-- Ids: "budget/settings", "months/YYYY-MM", "txns/<id>", "jar/<id>". Money is in fils, gold in milligrams, shares in 1/100 of a percent.
