-- Flagga varor på inköpslistan ("Viktig", Pontus 2026-12-17): hushållet markerar de varor som måste
-- köpas nu, och listan kan visa bara dem ("Viktigast") när det är bråttom i affären.
--
-- shopping_flag: en rad per flaggad linje (line_key som i shopping_check: `r:`, `t:` eller `c:`), delad
-- av hushållet, vem som helst i hushållet flaggar och tar bort. Flaggan hör inte till en veckoplan,
-- eftersom en egen vara också gäller över veckor; den slutar i stället gälla när linjen bockas av (appen
-- tar bort den då) och efter 14 dagar (appen läser bara färska flaggor). Raden håller aldrig något
-- annat än nyckeln och vem som flaggade.
--
-- Samma regler som shopping_check (Story 21.2a): hushållets rader, household_id fylls av
-- my_household_id(), en ny rad nämner den som gjorde den, och en rad byter aldrig hushåll eller upphovsman.

set local lock_timeout = '5s';

create table public.shopping_flag (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.my_household_id() references public.household (id) on delete cascade,
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  line_key text not null,
  created_at timestamptz not null default now(),
  constraint shopping_flag_line_key_check check (
    line_key ~ '^r:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:(g|kg|ml|cl|dl|l|krm|tsk|msk|st|förp|klyfta|kruka|knippe|skiva|-)$'
    or line_key ~ '^c:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    or (line_key ~ '^t:([^[:space:]]+( [^[:space:]]+)*)?$' and char_length(line_key) <= 302)
  ),
  -- Flagging twice (two phones) is one row.
  constraint shopping_flag_household_id_line_key_key unique (household_id, line_key)
);

create trigger household_fill before insert on public.shopping_flag
  for each row execute function public.household_fill();
create trigger household_row_guard before update on public.shopping_flag
  for each row execute function public.household_row_guard();

alter table public.shopping_flag enable row level security;

create policy shopping_flag_household_rows on public.shopping_flag
  for all to authenticated
  using (household_id = (select public.my_household_id()))
  with check (household_id = (select public.my_household_id()));
create policy shopping_flag_insert_as_self on public.shopping_flag
  as restrictive for insert to authenticated
  with check (user_id = (select auth.uid()));

revoke all on table public.shopping_flag from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.shopping_flag to authenticated, service_role;
