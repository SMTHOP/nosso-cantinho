-- =====================================================================
-- Nosso Cantinho — pet mais tranquilo: uma visita por dia basta
-- Onde rodar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

-- Taxas por hora: barriguinha −1,25 (>2 dias até a fome), felicidade −0,8, energia −1.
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
    private.clamp100(p.hunger    - 1.25 * h.hours),
    private.clamp100(p.happiness - 0.8  * h.hours),
    private.clamp100(p.energy    - 1.0  * h.hours)
  from h;
$$;

-- Comida +60 (era +35), carinho +15 (era +8), soneca de 8 h (era 30 min).
-- Quem já tem os valores novos não muda nada (o replace não encontra o antigo).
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
