-- Inbjudningar visar användning (Pontus 2026-12-17): för varje inbjuden som har ett konto, när personen
-- senast använde appen, hur många dagar de varit aktiva de senaste 30 dagarna och hur mycket data de har.
--
-- Bara siffror och tider lämnar databasen, aldrig något innehåll (inga namn på rätter, varor eller recept).
-- Samma ägarkontroll som förut: app_invites() är bara för appens ägare (42501 för alla andra).
--
-- "Senast aktiv" är den senaste av inloggningens förnyelse (auth.sessions, den förnyas medan appen är öppen),
-- senaste inloggning och det senaste personen själv skapade (check, egen post, vara, plan, recept, AI-anrop).
-- "Aktiva dagar" räknar dagar (svensk tid) med något personen själv skapade; ren läsning syns alltså inte där.

set local lock_timeout = '5s';

drop function public.app_invites();

create function public.app_invites()
returns table (
  id uuid,
  email text,
  created_at timestamptz,
  expires_at timestamptz,
  accepted boolean,
  last_active_at timestamptz,
  active_days_30 integer,
  pantry_items integer,
  recipes integer,
  meal_plans integer,
  shopping_items integer,
  things integer,
  ai_calls_30 integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_app_owner() then
    raise exception 'not the owner' using errcode = '42501';
  end if;
  return query
    select
      v.id, v.email, v.created_at, v.expires_at, v.used_by is not null,
      u.last_active_at,
      coalesce(u.active_days_30, 0),
      coalesce(d.pantry_items, 0),
      coalesce(d.recipes, 0),
      coalesce(d.meal_plans, 0),
      coalesce(d.shopping_items, 0),
      coalesce(d.things, 0),
      coalesce(d.ai_calls_30, 0)
    from public.app_invite as v
    left join lateral (
      with acts as (
        select s.updated_at as at from auth.sessions as s where s.user_id = v.used_by
        union all select a.last_sign_in_at from auth.users as a where a.id = v.used_by
        union all select c.created_at from public.shopping_check as c where c.user_id = v.used_by
        union all select i.created_at from public.shopping_custom_item as i where i.user_id = v.used_by
        union all select p.created_at from public.pantry_item as p where p.user_id = v.used_by
        union all select m.created_at from public.meal_plan as m where m.user_id = v.used_by
        union all select r.created_at from public.recipe as r where r.user_id = v.used_by
        union all select t.created_at from public.thing_item as t where t.user_id = v.used_by
        union all select x.created_at from public.ai_usage as x where x.user_id = v.used_by
      )
      select
        max(acts.at) as last_active_at,
        (count(distinct (acts.at at time zone 'Europe/Stockholm')::date)
          filter (where acts.at > now() - interval '30 days'))::integer as active_days_30
      from acts
    ) as u on v.used_by is not null
    left join lateral (
      select
        (select count(*) from public.pantry_item as p where p.user_id = v.used_by)::integer as pantry_items,
        (select count(*) from public.recipe as r where r.user_id = v.used_by)::integer as recipes,
        (select count(*) from public.meal_plan as m where m.user_id = v.used_by)::integer as meal_plans,
        (select count(*) from public.shopping_custom_item as i where i.user_id = v.used_by)::integer as shopping_items,
        (select count(*) from public.thing_item as t where t.user_id = v.used_by)::integer as things,
        (select count(*) from public.ai_usage as x where x.user_id = v.used_by and x.created_at > now() - interval '30 days')::integer as ai_calls_30
    ) as d on v.used_by is not null
    order by v.created_at desc, v.id;
end;
$$;

revoke all on function public.app_invites() from public, anon, authenticated, service_role;
grant execute on function public.app_invites() to authenticated;
