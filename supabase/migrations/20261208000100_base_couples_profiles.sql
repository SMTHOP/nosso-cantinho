-- =====================================================================
-- Nosso Cantinho — Fase 1: base (casais, perfis, RLS)
-- Onde rodar: Supabase → SQL Editor (cole e execute este arquivo inteiro)
--             ou `supabase db push` com a CLI ligada ao projeto.
-- =====================================================================

-- Schema "private": NÃO é exposto pela API REST do Supabase (só "public" é).
-- Funções auxiliares SECURITY DEFINER ficam aqui para não virarem RPC pública.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------
create table public.couples (
  id         uuid primary key default gen_random_uuid(),
  name       text check (name is null or char_length(name) between 1 and 60),
  created_at timestamptz not null default now()
);

-- Um perfil por usuário do Auth; o vínculo com o casal mora aqui.
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  couple_id    uuid not null references public.couples (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  created_at   timestamptz not null default now()
);

create index profiles_couple_id_idx on public.profiles (couple_id);

-- ---------------------------------------------------------------------
-- Funções auxiliares (SECURITY DEFINER + search_path fixo e vazio)
-- Como rodam com o dono da tabela, leem "profiles" sem disparar RLS,
-- o que evita recursão infinita dentro das próprias políticas.
-- ---------------------------------------------------------------------
create or replace function private.is_couple_member(couple_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.couple_id = is_couple_member.couple_id
  );
$$;

-- Devolve o casal do usuário logado (ou null). Útil nas RPCs das próximas fases.
create or replace function private.my_couple_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.couple_id from public.profiles p where p.id = auth.uid();
$$;

revoke all on function private.is_couple_member(uuid) from public, anon;
revoke all on function private.my_couple_id() from public, anon;
grant execute on function private.is_couple_member(uuid) to authenticated;
grant execute on function private.my_couple_id() to authenticated;

-- ---------------------------------------------------------------------
-- Trigger: um casal tem no máximo 2 membros
-- ---------------------------------------------------------------------
create or replace function private.enforce_couple_max_members()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  member_count int;
begin
  -- Trava a linha do casal: duas inserções simultâneas não furam o limite.
  perform 1 from public.couples c where c.id = new.couple_id for update;

  select count(*) into member_count
  from public.profiles p
  where p.couple_id = new.couple_id
    and p.id <> new.id;

  if member_count >= 2 then
    raise exception 'Este casal já tem 2 membros.'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_couple_max_members() from public, anon, authenticated;

create trigger profiles_max_two_members
  before insert or update of couple_id on public.profiles
  for each row execute function private.enforce_couple_max_members();

-- ---------------------------------------------------------------------
-- Privilégios: o Supabase concede ALL a anon/authenticated por padrão.
-- Retiramos tudo e devolvemos só o mínimo (defesa em profundidade, além do RLS).
-- ---------------------------------------------------------------------
revoke all on public.couples  from anon, authenticated;
revoke all on public.profiles from anon, authenticated;

grant select on public.couples  to authenticated;
grant select on public.profiles to authenticated;
-- Só o apelido pode ser alterado pelo próprio usuário; couple_id/id nunca.
grant update (display_name) on public.profiles to authenticated;

-- ---------------------------------------------------------------------
-- RLS — ativado em TODAS as tabelas
-- ---------------------------------------------------------------------
alter table public.couples  enable row level security;
alter table public.profiles enable row level security;

create policy "couples: membros leem o próprio casal"
  on public.couples for select
  to authenticated
  using (private.is_couple_member(id));

create policy "profiles: membros leem perfis do próprio casal"
  on public.profiles for select
  to authenticated
  using (private.is_couple_member(couple_id));

create policy "profiles: cada um edita o próprio perfil"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Sem políticas de INSERT/DELETE: casais e perfis só nascem pelo seed (rodado
-- no SQL Editor como postgres, que ignora RLS).
