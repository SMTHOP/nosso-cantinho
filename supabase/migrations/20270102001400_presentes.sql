-- =====================================================================
-- Nosso Cantinho — presentes (um mimo com recado)
-- Onde rodar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Rode DEPOIS de 20270101001300_loja.sql. Pode rodar mais de uma vez.
--
-- Mesmo padrão dos bilhetes: o cliente só LÊ; toda escrita passa por RPC, que
-- define quem mandou e o casal no servidor. Presente é de graça e fica guardado.
-- =====================================================================

create table if not exists public.gifts (
  id                  bigint generated always as identity primary key,
  couple_id           uuid not null references public.couples (id) on delete cascade,
  sender_id           uuid not null references auth.users (id) on delete cascade,
  kind                text not null,
  message             text check (message is null or char_length(message) between 1 and 140), -- null = recado padrão do presente
  created_at          timestamptz not null default now(),
  opened_at           timestamptz, -- quando a outra pessoa desembrulhou
  push_sent_at        timestamptz, -- aviso "te mandou um presente" já saiu
  opened_push_sent_at timestamptz  -- aviso "abriu o seu presente" já saiu
);
create index if not exists gifts_couple_id_idx on public.gifts (couple_id, id desc);
create index if not exists gifts_sender_idx    on public.gifts (sender_id, created_at desc);

-- Lista fechada (espelha GIFTS em src/lib/gifts.ts).
alter table public.gifts drop constraint if exists gifts_kind_check;
alter table public.gifts add constraint gifts_kind_check check (kind in
  ('rosa', 'buque', 'chocolate', 'cafe', 'urso', 'bolo', 'medalha', 'trevo', 'cha', 'guardachuva', 'lua', 'pombinha'));

-- Estante: quantos de cada presente já foram abertos, por quem mandou.
create or replace view public.gift_shelf
with (security_invoker = true) as
select g.couple_id, g.sender_id, g.kind, count(*)::int as total
from public.gifts g
where g.opened_at is not null
group by g.couple_id, g.sender_id, g.kind;

-- ---------------------------------------------------------------------
-- RPCs do navegador
-- ---------------------------------------------------------------------
create or replace function public.send_gift(p_kind text, p_message text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
  clean text := nullif(btrim(coalesce(p_message, '')), '');
  recent int;
begin
  if p_kind is null or p_kind not in
    ('rosa', 'buque', 'chocolate', 'cafe', 'urso', 'bolo', 'medalha', 'trevo', 'cha', 'guardachuva', 'lua', 'pombinha') then
    return private.result(false, 'Escolha um presente da lista.');
  end if;
  if char_length(clean) > 140 then
    return private.result(false, 'O recado pode ter até 140 letras.');
  end if;

  -- Freio anti-enxurrada: no máximo 5 por minuto.
  select count(*) into recent
  from public.gifts g
  where g.sender_id = auth.uid() and g.created_at > now() - interval '1 minute';
  if recent >= 5 then
    return private.result(false, 'Quanto mimo! Espera um minutinho para mandar outro. 🎁');
  end if;

  insert into public.gifts (couple_id, sender_id, kind, message) values (c, auth.uid(), p_kind, clean);
  return private.result(true, 'Presente embrulhado e entregue! 🎁');
end;
$$;

-- Só quem RECEBEU abre.
create or replace function public.open_gift(p_gift_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
begin
  update public.gifts
     set opened_at = now()
   where id = p_gift_id and couple_id = c and sender_id <> auth.uid() and opened_at is null;
  return private.result(found, case when found then 'ok' else 'Esse presente já foi aberto.' end);
end;
$$;

-- ---------------------------------------------------------------------
-- RPCs da Edge Function (SÓ service_role): cada aviso sai uma vez só.
-- ---------------------------------------------------------------------
-- p_user acabou de MANDAR um presente: avisa quem recebe (sem contar qual é).
create or replace function public.push_claim_gift(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.gifts
     set push_sent_at = now()
   where sender_id = p_user and push_sent_at is null and opened_at is null
     and created_at > now() - interval '10 minutes';
  return case when found then private.partner_push(p_user, 'gift') end;
end;
$$;

-- p_user acabou de ABRIR um presente: avisa quem mandou.
create or replace function public.push_claim_gift_opened(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.gifts g
     set opened_push_sent_at = now()
    from public.profiles eu
   where eu.id = p_user and g.couple_id = eu.couple_id and g.sender_id <> p_user
     and g.opened_push_sent_at is null and g.opened_at > now() - interval '10 minutes';
  return case when found then private.partner_push(p_user, 'gift') end;
end;
$$;

-- ---------------------------------------------------------------------
-- Corações: mandar e abrir presente também contam, uma vez por dia
-- ---------------------------------------------------------------------
create or replace function private.heart_value(p_action text)
returns int
language sql
immutable
set search_path = ''
as $$
  select case when p_action in (
    'feed', 'play', 'pet', 'sleep', 'wake', 'water', 'sun',
    'mood', 'note', 'read', 'gift', 'open_gift',
    'abraco', 'beijo', 'cafune', 'maos', 'colo', 'cutucar'
  ) then 20 end;
$$;

create or replace function private.earn_heart_from_gift()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.earn_heart(new.couple_id, new.sender_id, 'gift');
  else
    perform private.earn_heart(new.couple_id, auth.uid(), 'open_gift');
  end if;
  return null;
end;
$$;

drop trigger if exists gifts_earn_heart on public.gifts;
create trigger gifts_earn_heart after insert on public.gifts
  for each row execute function private.earn_heart_from_gift();

drop trigger if exists gifts_open_earn_heart on public.gifts;
create trigger gifts_open_earn_heart after update of opened_at on public.gifts
  for each row when (old.opened_at is null and new.opened_at is not null)
  execute function private.earn_heart_from_gift();

-- ---------------------------------------------------------------------
-- Privilégios e RLS: o cliente só LÊ
-- ---------------------------------------------------------------------
alter table public.gifts enable row level security;
revoke all on public.gifts, public.gift_shelf from public, anon, authenticated;
grant select on public.gifts, public.gift_shelf to authenticated;

drop policy if exists "gifts: membros leem presentes do casal" on public.gifts;
create policy "gifts: membros leem presentes do casal"
  on public.gifts for select to authenticated
  using (private.is_couple_member(couple_id));

revoke all on function public.send_gift(text, text) from public, anon;
revoke all on function public.open_gift(bigint)     from public, anon;
grant execute on function public.send_gift(text, text) to authenticated;
grant execute on function public.open_gift(bigint)     to authenticated;

revoke all on function private.heart_value(text)           from public, anon, authenticated;
revoke all on function private.earn_heart_from_gift()      from public, anon, authenticated;
revoke all on function public.push_claim_gift(uuid)        from public, anon, authenticated;
revoke all on function public.push_claim_gift_opened(uuid) from public, anon, authenticated;
grant execute on function public.push_claim_gift(uuid)        to service_role;
grant execute on function public.push_claim_gift_opened(uuid) to service_role;

-- Realtime: o embrulho aparece na sala na hora.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'gifts')
  then
    alter publication supabase_realtime add table public.gifts;
  end if;
end;
$$;

-- Faz a API enxergar tudo na hora.
notify pgrst, 'reload schema';

select 'Pronto! Já dá para mandar presentes. 🎁' as resultado;
