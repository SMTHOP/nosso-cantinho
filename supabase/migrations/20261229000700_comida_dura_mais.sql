-- Nosso Cantinho: a comida do pet dura mais. Pode rodar mais de uma vez.

-- Barriguinha: 0,8 por hora (era 1,25).
create or replace function private.pet_now(p public.pets)
returns table (hunger smallint, happiness smallint, energy smallint)
language sql
stable
set search_path = ''
as $$
  with h as (
    select greatest(0, extract(epoch from (now() - p.stats_at)) / 3600.0) as hours
  )
  select
    private.clamp100(p.hunger    - 0.8 * h.hours),
    private.clamp100(p.happiness - 0.8 * h.hours),
    private.clamp100(p.energy    - 1.0 * h.hours)
  from h;
$$;

-- Intervalo entre refeições: 8 horas (era 2).
create or replace function private.cooldown(action text)
returns interval
language sql
immutable
set search_path = ''
as $$
  select case action
    when 'feed'  then interval '8 hours'
    when 'play'  then interval '1 hour'
    when 'pet'   then interval '10 minutes'
    when 'sleep' then interval '6 hours'
    when 'sun'   then interval '12 hours'
    else interval '0'
  end;
$$;

-- Garante os ajustes anteriores: comida +60, carinho +15, soneca de 8 horas.
do $do$
declare
  def text := pg_get_functiondef('private.pet_action(text)'::regprocedure);
begin
  def := replace(def, 's.hunger + 35)', 's.hunger + 60)');
  def := replace(def, 's.happiness + 8)', 's.happiness + 15)');
  def := replace(def, 'interval ''30 minutes''', 'interval ''8 hours''');
  execute def;
end;
$do$;

select 'Pronto! A comida agora dura mais de 3 dias. 🍖' as resultado;
