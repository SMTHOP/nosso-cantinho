-- =====================================================================
-- Nosso Cantinho — avatares desenhados
-- Onde rodar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

-- Guarda só as escolhas (ex.: {"hair":"chanel","hairColor":"ruivo",...}), não uma foto.
alter table public.profiles add column if not exists avatar jsonb;

-- Cada pessoa muda apenas o próprio avatar; só valores da lista são aceitos.
create or replace function public.set_avatar(p_avatar jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_couple();

  if  coalesce(p_avatar->>'skin', '')      in ('clara', 'bege', 'dourada', 'morena', 'marrom', 'escura')
  and coalesce(p_avatar->>'hair', '')      in ('careca', 'raspado', 'curto', 'joaozinho', 'chanel', 'medio', 'longo', 'cacheado', 'coque')
  and coalesce(p_avatar->>'hairColor', '') in ('preto', 'castanho', 'mel', 'loiro', 'ruivo', 'grisalho', 'rosa')
  and coalesce(p_avatar->>'glasses', '')   in ('sem', 'redondo', 'quadrado')
  and coalesce(p_avatar->>'beard', '')     in ('sem', 'rala', 'cheia', 'bigode')
  and coalesce(p_avatar->>'color', '')     in ('rosa', 'azul', 'verde', 'amarelo', 'lilas')
  then
    update public.profiles
       set avatar = jsonb_build_object(
             'skin', p_avatar->>'skin', 'hair', p_avatar->>'hair', 'hairColor', p_avatar->>'hairColor',
             'glasses', p_avatar->>'glasses', 'beard', p_avatar->>'beard', 'color', p_avatar->>'color')
     where id = auth.uid();
    return private.result(true, 'Ficou a sua cara! ✨');
  end if;

  return private.result(false, 'Escolha uma opção da lista em cada parte.');
end;
$$;

revoke all on function public.set_avatar(jsonb) from public, anon;
grant execute on function public.set_avatar(jsonb) to authenticated;

-- Faz a API enxergar a função e a coluna novas na hora.
notify pgrst, 'reload schema';

select 'Pronto! Já dá para montar os avatares. ✨' as resultado;
