-- =====================================================================
-- Nosso Cantinho — corações (a moedinha da casa)
-- Onde rodar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Rode DEPOIS de 20261230001100_carinhos.sql. Pode rodar mais de uma vez.
-- Se rodar este de novo depois da loja, rode também 20270101001300_loja.sql (saldo) e
-- 20270102001400_presentes.sql (saldo e corações dos presentes).
--
-- Regras:
--   * O cofrinho é do casal; cada pessoa ganha 20 corações por ação, uma vez por dia.
--   * O dia vira à meia-noite de Brasília.
--   * Quem credita são triggers nas tabelas do jogo: só conta ação que deu
--     certo, e o navegador não tem como pedir corações.
-- =====================================================================

create table if not exists public.heart_earnings (
  id         bigint generated always as identity primary key,
  couple_id  uuid not null references public.couples (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  action     text not null,
  day        date not null,
  amount     int  not null check (amount > 0),
  created_at timestamptz not null default now(),
  -- É esta regra que garante o "uma vez por dia", mesmo com cliques simultâneos.
  constraint heart_earnings_once_a_day unique (user_id, day, action)
);
create index if not exists heart_earnings_couple_day_idx on public.heart_earnings (couple_id, day);

create or replace function private.heart_day()
returns date
language sql
stable
set search_path = ''
as $$ select (now() at time zone 'America/Sao_Paulo')::date; $$;

-- Quantos corações vale cada ação (espelha HEART_ACTIONS em src/lib/hearts.ts).
-- null = não dá coração. Regar demais ("water_soggy") fica de fora de propósito.
create or replace function private.heart_value(p_action text)
returns int
language sql
immutable
set search_path = ''
as $$
  select case when p_action in (
    'feed', 'play', 'pet', 'sleep', 'wake', 'water', 'sun',
    'mood', 'note', 'read',
    'abraco', 'beijo', 'cafune', 'maos', 'colo', 'cutucar'
  ) then 20 end;
$$;

-- Quem rodou a primeira versão deste arquivo ganhava 1 por ação: acerta para 20.
update public.heart_earnings set amount = 20 where amount = 1;

create or replace function private.earn_heart(p_couple uuid, p_user uuid, p_action text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v int := private.heart_value(p_action);
begin
  if v is null or p_user is null then
    return;
  end if;
  insert into public.heart_earnings (couple_id, user_id, action, day, amount)
  values (p_couple, p_user, p_action, private.heart_day(), v)
  on conflict on constraint heart_earnings_once_a_day do nothing;
end;
$$;

-- ---------------------------------------------------------------------
-- Triggers: cada ação do site passa por uma destas tabelas
-- ---------------------------------------------------------------------
create or replace function private.earn_heart_from_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'care_log' then
    perform private.earn_heart(new.couple_id, new.actor_id, new.action);
  elsif tg_table_name = 'moods' then
    perform private.earn_heart(new.couple_id, new.user_id, 'mood');
  elsif tg_table_name = 'affections' then
    perform private.earn_heart(new.couple_id, new.sender_id, new.kind);
  elsif tg_table_name = 'notes' and tg_op = 'INSERT' then
    perform private.earn_heart(new.couple_id, new.author_id, 'note');
  elsif tg_table_name = 'notes' then
    perform private.earn_heart(new.couple_id, auth.uid(), 'read');
  end if;
  return null;
end;
$$;

drop trigger if exists care_log_earn_heart on public.care_log;
create trigger care_log_earn_heart after insert on public.care_log
  for each row execute function private.earn_heart_from_row();

drop trigger if exists moods_earn_heart on public.moods;
create trigger moods_earn_heart after insert or update of set_at on public.moods
  for each row execute function private.earn_heart_from_row();

drop trigger if exists affections_earn_heart on public.affections;
create trigger affections_earn_heart after insert on public.affections
  for each row execute function private.earn_heart_from_row();

drop trigger if exists notes_earn_heart on public.notes;
create trigger notes_earn_heart after insert on public.notes
  for each row execute function private.earn_heart_from_row();

drop trigger if exists notes_read_earn_heart on public.notes;
create trigger notes_read_earn_heart after update of read_at on public.notes
  for each row when (old.read_at is null and new.read_at is not null)
  execute function private.earn_heart_from_row();

-- ---------------------------------------------------------------------
-- Leitura: saldo do casal + o que cada um já ganhou hoje
-- ---------------------------------------------------------------------
create or replace view public.heart_status
with (security_invoker = true) as
select
  c.id as couple_id,
  coalesce((select sum(h.amount) from public.heart_earnings h where h.couple_id = c.id), 0)::int as total,
  coalesce((
    select jsonb_agg(jsonb_build_object('user_id', h.user_id, 'action', h.action) order by h.id)
    from public.heart_earnings h
    where h.couple_id = c.id and h.day = private.heart_day()
  ), '[]'::jsonb) as today
from public.couples c;

-- ---------------------------------------------------------------------
-- Privilégios e RLS: o cliente só LÊ
-- ---------------------------------------------------------------------
alter table public.heart_earnings enable row level security;
revoke all on public.heart_earnings, public.heart_status from public, anon, authenticated;
grant select on public.heart_earnings, public.heart_status to authenticated;

drop policy if exists "heart_earnings: membros leem os corações do casal" on public.heart_earnings;
create policy "heart_earnings: membros leem os corações do casal"
  on public.heart_earnings for select to authenticated
  using (private.is_couple_member(couple_id));

revoke all on function private.heart_day()                   from public, anon;
revoke all on function private.heart_value(text)             from public, anon, authenticated;
revoke all on function private.earn_heart(uuid, uuid, text)  from public, anon, authenticated;
revoke all on function private.earn_heart_from_row()         from public, anon, authenticated;
grant execute on function private.heart_day() to authenticated; -- usada dentro da view

-- Realtime: o contador sobe na hora quando a outra pessoa ganha um coração.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'heart_earnings')
  then
    alter publication supabase_realtime add table public.heart_earnings;
  end if;
end;
$$;

-- Faz a API enxergar tudo na hora.
notify pgrst, 'reload schema';

select 'Pronto! O cofrinho de corações já está valendo. 💗' as resultado;
