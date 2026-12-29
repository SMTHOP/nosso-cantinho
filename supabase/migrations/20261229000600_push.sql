-- =====================================================================
-- Nosso Cantinho — notificações de bilhetinho (Web Push)
-- Onde rodar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Pode rodar mais de uma vez sem problema.
--
-- Quem envia o aviso é a Edge Function "avisar-bilhete". Os endereços dos
-- aparelhos e a chave de envio ficam no schema "private" (fora da API): nem
-- o próprio casal consegue ler pelo navegador.
-- =====================================================================

-- Aparelhos que aceitaram receber avisos.
create table if not exists private.push_subscriptions (
  endpoint   text primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  updated_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on private.push_subscriptions (user_id);

-- Par de chaves VAPID, criado pela Edge Function no primeiro uso (uma linha só).
create table if not exists private.push_keys (
  id          boolean primary key default true check (id),
  public_key  text not null,
  private_key text not null
);

alter table private.push_subscriptions enable row level security;
alter table private.push_keys          enable row level security;
revoke all on private.push_subscriptions, private.push_keys from public, anon, authenticated;

-- Marca que o aviso daquele bilhete já saiu (cada bilhete avisa uma vez só).
alter table public.notes add column if not exists push_sent_at timestamptz;

-- ---------------------------------------------------------------------
-- RPCs do navegador (usuário logado e membro do casal)
-- ---------------------------------------------------------------------
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_couple();

  -- Só serviços de push conhecidos (Chrome/Android, Apple, Firefox, Edge):
  -- a função nunca envia nada para um endereço arbitrário.
  if p_endpoint is null or char_length(p_endpoint) > 2000 or p_endpoint !~
     '^https://(([a-z0-9-]+\.)*googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'
  then
    return private.result(false, 'Este navegador não é compatível com os avisos.');
  end if;
  if coalesce(p_p256dh, '') !~ '^[A-Za-z0-9_-]{80,100}$' or coalesce(p_auth, '') !~ '^[A-Za-z0-9_-]{16,40}$' then
    return private.result(false, 'Dados de notificação inválidos.');
  end if;

  -- O mesmo aparelho pode trocar de conta: passa a avisar quem está logado.
  insert into private.push_subscriptions (endpoint, user_id, p256dh, auth)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh,
        auth = excluded.auth, updated_at = now();

  -- No máximo 5 aparelhos por pessoa (fica com os mais recentes).
  delete from private.push_subscriptions s
  where s.user_id = auth.uid()
    and s.endpoint not in (
      select x.endpoint from private.push_subscriptions x
      where x.user_id = auth.uid()
      order by x.updated_at desc, x.endpoint limit 5
    );

  return private.result(true, 'Notificações ligadas! 🔔');
end;
$$;

create or replace function public.remove_push_subscription(p_endpoint text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_couple();
  delete from private.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
  return private.result(true, 'Notificações desligadas.');
end;
$$;

-- ---------------------------------------------------------------------
-- RPCs da Edge Function (SÓ service_role; o navegador não consegue chamar)
-- ---------------------------------------------------------------------

-- Devolve as chaves; se ainda não existirem, guarda as que foram propostas.
create or replace function public.push_keys_get_or_create(p_public text default null, p_private text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_public is not null and p_private is not null then
    insert into private.push_keys (public_key, private_key) values (p_public, p_private)
    on conflict (id) do nothing;
  end if;
  return (select jsonb_build_object('publicKey', k.public_key, 'privateKey', k.private_key) from private.push_keys k);
end;
$$;

-- Reserva os bilhetes recentes de p_user ainda não avisados nem lidos e devolve
-- os aparelhos da outra pessoa. Sem bilhete novo → lista vazia (não dá para
-- usar a função para mandar avisos à toa).
create or replace function public.push_claim_note(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.notes
     set push_sent_at = now()
   where author_id = p_user
     and push_sent_at is null
     and read_at is null
     and created_at > now() - interval '10 minutes';
  if not found then
    return '[]'::jsonb;
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
    from public.profiles eu
    join public.profiles outra on outra.couple_id = eu.couple_id and outra.id <> eu.id
    join private.push_subscriptions s on s.user_id = outra.id
    where eu.id = p_user
  ), '[]'::jsonb);
end;
$$;

-- Aparelhos da própria pessoa (para o aviso de teste ao ligar).
create or replace function public.push_own_devices(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]'::jsonb)
  from private.push_subscriptions s
  join public.profiles p on p.id = s.user_id
  where s.user_id = p_user;
$$;

-- Aparelho que não existe mais (desinstalou, limpou os dados...).
create or replace function public.push_forget_device(p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$ delete from private.push_subscriptions where endpoint = p_endpoint; $$;

-- ---------------------------------------------------------------------
-- Privilégios
-- ---------------------------------------------------------------------
revoke all on function public.save_push_subscription(text, text, text) from public, anon;
revoke all on function public.remove_push_subscription(text)           from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;
grant execute on function public.remove_push_subscription(text)           to authenticated;

revoke all on function public.push_keys_get_or_create(text, text) from public, anon, authenticated;
revoke all on function public.push_claim_note(uuid)               from public, anon, authenticated;
revoke all on function public.push_own_devices(uuid)              from public, anon, authenticated;
revoke all on function public.push_forget_device(text)            from public, anon, authenticated;
grant execute on function public.push_keys_get_or_create(text, text) to service_role;
grant execute on function public.push_claim_note(uuid)               to service_role;
grant execute on function public.push_own_devices(uuid)              to service_role;
grant execute on function public.push_forget_device(text)            to service_role;

select 'Pronto! Banco preparado para as notificações. 🔔' as resultado;
