-- =====================================================================
-- Nosso Cantinho — acordar o pet antes da hora
-- Onde rodar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

-- O diário passa a aceitar a ação "wake".
alter table public.care_log drop constraint if exists care_log_action_check;
alter table public.care_log add constraint care_log_action_check check (action in
  ('propose', 'adopt', 'feed', 'play', 'pet', 'sleep', 'wake', 'water', 'water_soggy', 'sun'));

-- Acorda sem castigo: a energia já ganha na soneca continua com ele.
create or replace function public.wake_pet()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
  pet_name text;
begin
  update public.pets
     set sleeping_until = now(), updated_at = now()
   where couple_id = c and status = 'adopted' and sleeping_until > now()
  returning name into pet_name;
  if not found then
    return private.result(false, 'Ele já está acordado! ☀️');
  end if;
  perform private.log_care(c, 'wake');
  return private.result(true, 'Bom dia, ' || pet_name || '! ☀️');
end;
$$;

revoke all on function public.wake_pet() from public, anon;
grant execute on function public.wake_pet() to authenticated;

-- Faz a API enxergar a função nova na hora.
notify pgrst, 'reload schema';

select 'Pronto! Já dá para acordar o pet. ☀️' as resultado;
