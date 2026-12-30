-- =====================================================================
-- Nosso Cantinho — carinhos (abraço, beijo, cafuné...)
-- Onde rodar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Pode rodar mais de uma vez sem problema.
--
-- Mesmo padrão dos bilhetes: o cliente só LÊ; toda escrita passa por RPC, que
-- define quem mandou e o casal no servidor.
-- =====================================================================

create table if not exists public.affections (
  id                bigint generated always as identity primary key,
  couple_id         uuid not null references public.couples (id) on delete cascade,
  sender_id         uuid not null references auth.users (id) on delete cascade,
  kind              text not null,
  created_at        timestamptz not null default now(),
  seen_at           timestamptz, -- quando a outra pessoa viu a animação
  push_sent_at      timestamptz, -- aviso "te deu um abraço" já saiu
  seen_push_sent_at timestamptz  -- aviso "viu o seu abraço" já saiu
);
create index if not exists affections_couple_id_idx on public.affections (couple_id, id desc);
create index if not exists affections_sender_idx    on public.affections (sender_id, created_at desc);

-- Lista fechada (espelha AFFECTIONS em src/lib/affection.ts).
alter table public.affections drop constraint if exists affections_kind_check;
alter table public.affections add constraint affections_kind_check
  check (kind in ('abraco', 'beijo', 'cafune', 'maos', 'colo', 'cutucar'));

-- ---------------------------------------------------------------------
-- RPCs do navegador
-- ---------------------------------------------------------------------
create or replace function public.send_affection(p_kind text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
  sent_text text;
  recent int;
begin
  sent_text := case p_kind
    when 'abraco'  then 'Abraço enviado! 🤗'
    when 'beijo'   then 'Beijo enviado! 💋'
    when 'cafune'  then 'Cafuné enviado! 🥰'
    when 'maos'    then 'Mãos dadas! 🤝'
    when 'colo'    then 'Colinho garantido! 😌'
    when 'cutucar' then 'Cutucada enviada! 👉'
  end;
  if sent_text is null then
    return private.result(false, 'Escolha um carinho da lista.');
  end if;

  -- Freio para não lotar o celular da outra pessoa: no máximo 6 por minuto.
  select count(*) into recent
  from public.affections a
  where a.sender_id = auth.uid() and a.created_at > now() - interval '1 minute';
  if recent >= 6 then
    return private.result(false, 'Quanto amor! Espera um minutinho para mandar mais. 💕');
  end if;

  insert into public.affections (couple_id, sender_id, kind) values (c, auth.uid(), p_kind);
  return private.result(true, sent_text);
end;
$$;

-- Só quem RECEBEU marca como visto (todos até p_up_to de uma vez).
create or replace function public.mark_affections_seen(p_up_to bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
begin
  update public.affections
     set seen_at = now()
   where couple_id = c
     and sender_id <> auth.uid()
     and id <= p_up_to
     and seen_at is null;
  return private.result(true, 'ok');
end;
$$;

-- ---------------------------------------------------------------------
-- RPCs da Edge Function (SÓ service_role)
-- Reservam o aviso (cada carinho avisa uma vez só) e devolvem os aparelhos da
-- outra pessoa, o apelido de p_user e o carinho. Nada novo → null.
-- ---------------------------------------------------------------------
create or replace function private.partner_push(p_user uuid, p_kind text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'name', eu.display_name,
    'kind', p_kind,
    'devices', coalesce((
      select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
      from public.profiles outra
      join private.push_subscriptions s on s.user_id = outra.id
      where outra.couple_id = eu.couple_id and outra.id <> eu.id
    ), '[]'::jsonb))
  from public.profiles eu
  where eu.id = p_user;
$$;

-- p_user acabou de MANDAR um carinho: avisa quem recebe.
create or replace function public.push_claim_affection(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  k text;
begin
  with reservados as (
    update public.affections
       set push_sent_at = now()
     where sender_id = p_user
       and push_sent_at is null
       and created_at > now() - interval '10 minutes'
    returning id, kind
  )
  select r.kind into k from reservados r order by r.id desc limit 1;
  if k is null then
    return null;
  end if;
  return private.partner_push(p_user, k);
end;
$$;

-- p_user acabou de VER um carinho: avisa quem mandou.
create or replace function public.push_claim_affection_seen(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  k text;
begin
  with reservados as (
    update public.affections a
       set seen_push_sent_at = now()
      from public.profiles eu
     where eu.id = p_user
       and a.couple_id = eu.couple_id
       and a.sender_id <> p_user
       and a.seen_push_sent_at is null
       and a.seen_at > now() - interval '10 minutes'
    returning a.id, a.kind
  )
  select r.kind into k from reservados r order by r.id desc limit 1;
  if k is null then
    return null;
  end if;
  return private.partner_push(p_user, k);
end;
$$;

-- ---------------------------------------------------------------------
-- Privilégios e RLS
-- ---------------------------------------------------------------------
alter table public.affections enable row level security;
revoke all on public.affections from public, anon, authenticated;
grant select on public.affections to authenticated;

drop policy if exists "affections: membros leem carinhos do casal" on public.affections;
create policy "affections: membros leem carinhos do casal"
  on public.affections for select to authenticated
  using (private.is_couple_member(couple_id));

revoke all on function public.send_affection(text)         from public, anon;
revoke all on function public.mark_affections_seen(bigint) from public, anon;
grant execute on function public.send_affection(text)         to authenticated;
grant execute on function public.mark_affections_seen(bigint) to authenticated;

revoke all on function private.partner_push(uuid, text)        from public, anon, authenticated;
revoke all on function public.push_claim_affection(uuid)       from public, anon, authenticated;
revoke all on function public.push_claim_affection_seen(uuid)  from public, anon, authenticated;
grant execute on function public.push_claim_affection(uuid)      to service_role;
grant execute on function public.push_claim_affection_seen(uuid) to service_role;

-- Realtime: a animação aparece na hora se a outra pessoa estiver com o site aberto.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'affections')
  then
    alter publication supabase_realtime add table public.affections;
  end if;
end;
$$;

-- Faz a API enxergar tudo na hora.
notify pgrst, 'reload schema';

select 'Pronto! Já dá para mandar carinhos. 🤗' as resultado;
