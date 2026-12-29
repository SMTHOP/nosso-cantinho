-- =====================================================================
-- Nosso Cantinho — o cacto pode ter nome
-- Onde rodar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

alter table public.cacti add column if not exists name text
  check (name is null or char_length(name) between 1 and 24);

-- Mesma view de antes + o nome (coluna nova sempre no fim).
create or replace view public.cactus_status
with (security_invoker = true) as
select
  k.couple_id, k.growth, k.good_streak,
  private.cactus_stage(k.growth) as stage,
  k.bloomed_at is not null as has_flower,
  k.last_watered_at,
  coalesce(k.soggy_until > now(), false) as is_soggy,
  k.soggy_until,
  coalesce(k.sun_until > now(), false) as in_sun,
  k.last_sun_at + private.cooldown('sun') as sun_ready_at,
  case
    when k.soggy_until > now() then 'encharcado'
    when k.last_watered_at is null then 'pronto'
    when now() - k.last_watered_at < interval '48 hours'  then 'hidratado'
    when now() - k.last_watered_at <= interval '120 hours' then 'pronto'
    else 'com_sede'
  end as thirst,
  k.last_watered_at + interval '48 hours'  as water_ideal_from,
  now() as server_now,
  k.name
from public.cacti k;

-- Qualquer um dos dois pode dar ou trocar o nome.
create or replace function public.name_cactus(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
  clean text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if char_length(clean) not between 1 and 24 then
    return private.result(false, 'O nome precisa ter de 1 a 24 letras.');
  end if;
  insert into public.cacti (couple_id, name) values (c, clean)
  on conflict (couple_id) do update set name = excluded.name, updated_at = now();
  return private.result(true, 'Prazer, ' || clean || '! 🌵');
end;
$$;

revoke all on function public.name_cactus(text) from public, anon;
grant execute on function public.name_cactus(text) to authenticated;

-- Faz a API enxergar a função e a coluna novas na hora.
notify pgrst, 'reload schema';

select 'Pronto! O cacto já pode ganhar um nome. 🌵' as resultado;
