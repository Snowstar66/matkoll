-- Högtider: a feast planned apart from the weeks (Julbordet, Påskbordet, Midsommar), shared by the household.
--
-- Until now the plans of a feast were kept on one phone. From here they are the household's: three tables, each with
-- household_id as on every table of the app's data (21.2a: default my_household_id(), household_fill, household_row_guard,
-- the same two policies, user_id is the member who made the row).
--
--   1. occasion: the feast: its kind, name, day, guests and status (planning, paused, locked).
--   2. occasion_dish: a recipe on a part of the table, with the amount per guest and the days before it is made. The
--      title is kept, so the list survives a recipe that is removed (recipe_id is then emptied).
--   3. occasion_check: a ticked line of the feast's own shopping list, one row per line, so two members ticking at once
--      never overwrite each other.
--
-- Additive: three new tables, nothing else is touched.

set local lock_timeout = '5s';

create table public.occasion (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.my_household_id() references public.household (id) on delete cascade,
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  type text not null,
  name text not null,
  day date,
  guests integer not null default 1,
  status text not null default 'planning',
  created_at timestamptz not null default now(),
  constraint occasion_type_check check (type in ('jul', 'nyar', 'pask', 'midsommar', 'kraftskiva', 'egen')),
  constraint occasion_name_check check (name = btrim(name) and char_length(name) between 1 and 40),
  constraint occasion_guests_check check (guests between 1 and 200),
  constraint occasion_status_check check (status in ('planning', 'paused', 'locked')),
  constraint occasion_id_household_key unique (id, household_id)
);

create index occasion_household_idx on public.occasion (household_id, created_at desc);

create table public.occasion_dish (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.my_household_id() references public.household (id) on delete cascade,
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  occasion_id uuid not null,
  recipe_id uuid,
  title text not null,
  course text not null,
  per_guest numeric(4, 2) not null default 0.5,
  prep_days smallint not null default 0,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  constraint occasion_dish_title_check check (char_length(title) between 1 and 120),
  constraint occasion_dish_course_check
    check (course in ('kallt', 'varmt', 'tillbehor', 'dessert', 'godis', 'forratt', 'potatis', 'grillat', 'tilltugg', 'kraftor')),
  constraint occasion_dish_per_guest_check check (per_guest > 0 and per_guest <= 5),
  constraint occasion_dish_prep_days_check check (prep_days between 0 and 30),
  -- A dish is always on an occasion of the same household.
  constraint occasion_dish_occasion_fkey foreign key (occasion_id, household_id)
    references public.occasion (id, household_id) on delete cascade,
  -- A dish is always a recipe of the same household; a removed recipe leaves the dish with its title.
  constraint occasion_dish_recipe_fkey foreign key (recipe_id, household_id)
    references public.recipe (id, household_id) on delete set null (recipe_id)
);

create index occasion_dish_occasion_idx on public.occasion_dish (occasion_id, position);
create index occasion_dish_recipe_idx on public.occasion_dish (recipe_id, household_id) where recipe_id is not null;

create table public.occasion_check (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.my_household_id() references public.household (id) on delete cascade,
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  occasion_id uuid not null,
  line_key text not null,
  created_at timestamptz not null default now(),
  constraint occasion_check_line_key_check check (char_length(line_key) between 1 and 200),
  constraint occasion_check_key unique (occasion_id, line_key),
  constraint occasion_check_occasion_fkey foreign key (occasion_id, household_id)
    references public.occasion (id, household_id) on delete cascade
);

alter table public.occasion enable row level security;
alter table public.occasion_dish enable row level security;
alter table public.occasion_check enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['occasion', 'occasion_dish', 'occasion_check'] loop
    -- The same two policies as every table of the household's data (21.2a).
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (household_id = (select public.my_household_id()))
         with check (household_id = (select public.my_household_id()))',
      t || '_household_rows', t);
    execute format(
      'create policy %I on public.%I as restrictive for insert to authenticated
         with check (user_id = (select auth.uid()))',
      t || '_insert_as_self', t);
    execute format('revoke all on table public.%I from public, anon, authenticated, service_role', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to service_role', t);
    execute format('create trigger household_fill before insert on public.%I for each row execute function public.household_fill()', t);
    execute format('create trigger household_row_guard before update on public.%I for each row execute function public.household_row_guard()', t);
  end loop;
end;
$$;
