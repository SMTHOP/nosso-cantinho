-- =====================================================================
-- Nosso Cantinho — Fase 2: pet, cacto, histórico de cuidados e Realtime
-- Onde rodar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Rode DEPOIS da migration da Fase 1. Rode uma vez só.
--
-- Regras do jogo (todas calculadas no servidor):
--   * O cliente só LÊ (tabelas e views). Toda mudança passa por funções RPC.
--   * Atributos decaem com o tempo a partir de timestamps (sem cron):
--       valor_atual = valor_salvo − taxa × horas desde stats_at
--   * Sem morte, sem punição: no mínimo o pet fica tristinho (valor 0).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------

-- Um pet por casal (couple_id é a chave). Nasce como "proposed" e só vira
-- "adopted" quando a OUTRA pessoa aceita a espécie e o nome: escolha a dois.
create table public.pets (
  couple_id      uuid primary key references public.couples (id) on delete cascade,
  status         text not null default 'proposed' check (status in ('proposed', 'adopted')),
  species        text not null check (species in ('gatinho', 'cachorrinho', 'coelho', 'hamster')),
  name           text not null check (char_length(btrim(name)) between 1 and 24),
  proposed_by    uuid references auth.users (id) on delete set null,
  -- Atributos 0–100, sempre "quanto maior, melhor".
  -- hunger = barriguinha cheia (100 = satisfeito, 0 = com muita fome).
  hunger         smallint not null default 80 check (hunger between 0 and 100),
  happiness      smallint not null default 80 check (happiness between 0 and 100),
  energy         smallint not null default 80 check (energy between 0 and 100),
  stats_at       timestamptz not null default now(), -- momento em que os valores acima valiam
  last_fed_at    timestamptz,
  last_played_at timestamptz,
  last_petted_at timestamptz,
  last_slept_at  timestamptz,
  sleeping_until timestamptz,
  adopted_at     timestamptz,
  updated_at     timestamptz not null default now()
);

-- Um cacto por casal, criado automaticamente.
create table public.cacti (
  couple_id        uuid primary key references public.couples (id) on delete cascade,
  growth           smallint not null default 0 check (growth >= 0),   -- pontos de cuidado correto
  good_streak      smallint not null default 0 check (good_streak >= 0), -- regas certas seguidas
  last_watered_at  timestamptz,
  soggy_until      timestamptz, -- "encharcado" até este momento
  last_sun_at      timestamptz,
  sun_until        timestamptz, -- tomando sol até este momento (visual)
  sun_since_water  boolean not null default false,
  bloomed_at       timestamptz, -- deu flor (fica para sempre)
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Histórico curto ("Fulana deu comida há 2h"). Só as RPCs escrevem aqui.
create table public.care_log (
  id         bigint generated always as identity primary key,
  couple_id  uuid not null references public.couples (id) on delete cascade,
  actor_id   uuid references auth.users (id) on delete set null,
  action     text not null check (action in
               ('propose', 'adopt', 'feed', 'play', 'pet', 'sleep', 'water', 'water_soggy', 'sun')),
  created_at timestamptz not null default now()
);
create index care_log_couple_created_idx on public.care_log (couple_id, id desc);

-- ---------------------------------------------------------------------
-- Regras (fonte única de verdade para cooldowns, decaimento e estágios)
-- ---------------------------------------------------------------------
create or replace function private.cooldown(action text)
returns interval
language sql
immutable
set search_path = ''
as $$
  select case action
    when 'feed'  then interval '2 hours'
    when 'play'  then interval '1 hour'
    when 'pet'   then interval '10 minutes'
    when 'sleep' then interval '6 hours'
    when 'sun'   then interval '12 hours'
    else interval '0'
  end;
$$;

create or replace function private.clamp100(v numeric)
returns smallint
language sql
immutable
set search_path = ''
as $$ select greatest(0, least(100, round(v)))::smallint; $$;

-- Valores ATUAIS do pet, aplicando o decaimento desde stats_at.
-- Taxas por hora: barriguinha −3 (≈33h de cheio a vazio), felicidade −2, energia −2,5.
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
    private.clamp100(p.hunger    - 3.0 * h.hours),
    private.clamp100(p.happiness - 2.0 * h.hours),
    private.clamp100(p.energy    - 2.5 * h.hours)
  from h;
$$;

create or replace function private.cactus_stage(growth int)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when growth >= 12 then 'grande'
    when growth >= 7  then 'medio'
    when growth >= 3  then 'pequeno'
    else 'broto'
  end;
$$;

-- Grava no histórico e mantém só os 100 registros mais recentes do casal.
create or replace function private.log_care(couple uuid, action text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.care_log (couple_id, actor_id, action) values (couple, auth.uid(), action);
  delete from public.care_log l
  where l.couple_id = couple
    and l.id < (select min(x.id) from (
      select c.id from public.care_log c where c.couple_id = couple order by c.id desc limit 100
    ) x);
end;
$$;

-- Respostas padronizadas das RPCs: {ok, message, ready_at?}
create or replace function private.result(ok boolean, message text, ready_at timestamptz default null)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object('ok', ok, 'message', message, 'ready_at', ready_at));
$$;

-- Garante que quem chama pertence a um casal; devolve o couple_id.
create or replace function private.require_couple()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c uuid := private.my_couple_id();
begin
  if c is null then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;
  return c;
end;
$$;

-- ---------------------------------------------------------------------
-- RPCs do pet
-- ---------------------------------------------------------------------

-- Sugere espécie + nome. Se já houver uma sugestão, ela é substituída.
create or replace function public.propose_pet(p_species text, p_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
  clean_name text := btrim(p_name);
  current_status text;
begin
  if p_species not in ('gatinho', 'cachorrinho', 'coelho', 'hamster') then
    return private.result(false, 'Espécie desconhecida.');
  end if;
  if clean_name is null or char_length(clean_name) not between 1 and 24 then
    return private.result(false, 'O nome precisa ter de 1 a 24 letras.');
  end if;

  select status into current_status from public.pets where couple_id = c for update;
  if current_status = 'adopted' then
    return private.result(false, 'Vocês já adotaram um pet. ♥');
  end if;

  insert into public.pets (couple_id, species, name, proposed_by)
  values (c, p_species, clean_name, auth.uid())
  on conflict (couple_id) do update
    set species = excluded.species, name = excluded.name,
        proposed_by = excluded.proposed_by, updated_at = now();

  perform private.log_care(c, 'propose');
  return private.result(true, 'Sugestão enviada! Agora é só esperar o aceite. 💌');
end;
$$;

-- Aceita a sugestão da outra pessoa (quem sugeriu não pode aceitar sozinho).
create or replace function public.accept_pet()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
  p public.pets;
begin
  select * into p from public.pets where couple_id = c for update;
  if not found then
    return private.result(false, 'Ainda não há nenhuma sugestão.');
  end if;
  if p.status = 'adopted' then
    return private.result(false, 'Vocês já adotaram um pet. ♥');
  end if;
  if p.proposed_by = auth.uid() then
    return private.result(false, 'A outra pessoa precisa aceitar a sua sugestão.');
  end if;

  update public.pets
     set status = 'adopted', adopted_at = now(),
         hunger = 80, happiness = 90, energy = 80, stats_at = now(), updated_at = now()
   where couple_id = c;

  perform private.log_care(c, 'adopt');
  return private.result(true, 'Bem-vindo(a) à família, ' || p.name || '! 🎉');
end;
$$;

-- Motor comum das ações do pet. Não é exposto: só as funções públicas abaixo chamam.
create or replace function private.pet_action(action text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
  p public.pets;
  s record;
  last_at timestamptz;
  ready timestamptz;
  msg text;
begin
  select * into p from public.pets where couple_id = c for update;
  if not found or p.status <> 'adopted' then
    return private.result(false, 'Vocês ainda não adotaram um pet.');
  end if;

  if p.sleeping_until > now() and action <> 'pet' then
    return private.result(false, 'Shhh… ' || p.name || ' está dormindo. 💤', p.sleeping_until);
  end if;

  last_at := case action
    when 'feed'  then p.last_fed_at
    when 'play'  then p.last_played_at
    when 'pet'   then p.last_petted_at
    when 'sleep' then p.last_slept_at
  end;
  ready := last_at + private.cooldown(action);
  if ready > now() then
    return private.result(false, 'Calma, ainda é cedinho para isso. ⏳', ready);
  end if;

  select * into s from private.pet_now(p);

  -- Recusas fofas (sem cooldown): o pet só não está a fim agora.
  if action = 'feed' and s.hunger >= 95 then
    return private.result(false, p.name || ' está de barriguinha cheia! 😋');
  elsif action = 'play' and s.energy < 15 then
    return private.result(false, p.name || ' está cansadinho demais. Que tal uma soneca?');
  elsif action = 'sleep' and s.energy >= 85 then
    return private.result(false, p.name || ' está sem sono nenhum! ⚡');
  end if;

  case action
    when 'feed' then
      s.hunger := private.clamp100(s.hunger + 35);
      s.happiness := private.clamp100(s.happiness + 5);
      msg := 'Nhac nhac! ' || p.name || ' adorou. 🍖';
    when 'play' then
      s.happiness := private.clamp100(s.happiness + 25);
      s.energy := private.clamp100(s.energy - 10);
      s.hunger := private.clamp100(s.hunger - 5);
      msg := 'Que farra! ' || p.name || ' amou brincar. 🧶';
    when 'pet' then
      s.happiness := private.clamp100(s.happiness + 8);
      msg := p.name || ' ronronou de felicidade. 💕';
    when 'sleep' then
      s.energy := private.clamp100(s.energy + 50);
      msg := 'Boa noite, ' || p.name || '. 🌙';
  end case;

  update public.pets
     set hunger = s.hunger, happiness = s.happiness, energy = s.energy,
         stats_at = now(), updated_at = now(),
         last_fed_at    = case when action = 'feed'  then now() else last_fed_at end,
         last_played_at = case when action = 'play'  then now() else last_played_at end,
         last_petted_at = case when action = 'pet'   then now() else last_petted_at end,
         last_slept_at  = case when action = 'sleep' then now() else last_slept_at end,
         sleeping_until = case when action = 'sleep' then now() + interval '30 minutes' else sleeping_until end
   where couple_id = c;

  perform private.log_care(c, action);
  return private.result(true, msg);
end;
$$;

create or replace function public.feed_pet() returns jsonb
language sql security definer set search_path = ''
as $$ select private.pet_action('feed'); $$;

create or replace function public.play_with_pet() returns jsonb
language sql security definer set search_path = ''
as $$ select private.pet_action('play'); $$;

create or replace function public.cuddle_pet() returns jsonb
language sql security definer set search_path = ''
as $$ select private.pet_action('pet'); $$;

create or replace function public.put_pet_to_sleep() returns jsonb
language sql security definer set search_path = ''
as $$ select private.pet_action('sleep'); $$;

-- ---------------------------------------------------------------------
-- RPCs do cacto
--   Rega ideal: entre 2 e 5 dias desde a última (≈ a cada 3 dias).
--   Antes de 2 dias → fica encharcado por 24h (fofo, não punitivo).
--   Rega certa: +1 crescimento (+1 bônus se tomou sol desde a última rega).
--   Estágios: broto (0) → pequeno (3) → médio (7) → grande (12).
--   Flor: grande + 3 regas certas seguidas. Depois que floresce, fica.
-- ---------------------------------------------------------------------
create or replace function public.water_cactus()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
  k public.cacti;
  hours numeric;
  new_growth int;
  new_streak int;
  msg text;
begin
  select * into k from public.cacti where couple_id = c for update;
  if not found then
    insert into public.cacti (couple_id) values (c) returning * into k;
  end if;

  if k.soggy_until > now() then
    return private.result(false, 'Ele ainda está encharcado! Deixa secar um pouquinho. 💧', k.soggy_until);
  end if;

  hours := extract(epoch from (now() - k.last_watered_at)) / 3600.0; -- null na 1ª rega

  if hours is not null and hours < 48 then
    -- Água demais: encharcado por 24h, a sequência recomeça. Sem perder crescimento.
    update public.cacti
       set last_watered_at = now(), soggy_until = now() + interval '24 hours',
           good_streak = 0, updated_at = now()
     where couple_id = c;
    perform private.log_care(c, 'water_soggy');
    return private.result(true, 'Ops, água demais! Ficou encharcadinho. 💦 Um solzinho ajuda a secar.');
  end if;

  if hours is null or hours <= 120 then
    new_growth := k.growth + 1 + (case when k.sun_since_water then 1 else 0 end);
    new_streak := k.good_streak + 1;
    msg := 'Na medida certa! O cacto agradece. 🌵';
  else
    -- Atrasou: tudo bem, ele só não cresce desta vez.
    new_growth := k.growth;
    new_streak := 0;
    msg := 'Ufa, que sede! Obrigado pela água. 🌵';
  end if;

  update public.cacti
     set last_watered_at = now(), growth = new_growth, good_streak = new_streak,
         sun_since_water = false, updated_at = now(),
         bloomed_at = coalesce(bloomed_at,
           case when private.cactus_stage(new_growth) = 'grande' and new_streak >= 3 then now() end)
   where couple_id = c;

  perform private.log_care(c, 'water');
  return private.result(true, msg);
end;
$$;

create or replace function public.sun_cactus()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
  k public.cacti;
  ready timestamptz;
  was_soggy boolean;
begin
  select * into k from public.cacti where couple_id = c for update;
  if not found then
    insert into public.cacti (couple_id) values (c) returning * into k;
  end if;

  ready := k.last_sun_at + private.cooldown('sun');
  if ready > now() then
    return private.result(false, 'Ele já tomou sol hoje. ☀️', ready);
  end if;

  was_soggy := coalesce(k.soggy_until > now(), false);

  update public.cacti
     set last_sun_at = now(), sun_until = now() + interval '3 hours',
         sun_since_water = true, updated_at = now(),
         -- O sol seca: tira 12h do tempo encharcado.
         soggy_until = case when was_soggy then soggy_until - interval '12 hours' else soggy_until end
   where couple_id = c;

  perform private.log_care(c, 'sun');
  return private.result(true, case when was_soggy
    then 'Solzinho bom! Já está secando. ☀️💧'
    else 'Banho de sol tomado! ☀️' end);
end;
$$;

-- ---------------------------------------------------------------------
-- Views de leitura (security_invoker: respeitam o RLS de quem consulta)
-- ---------------------------------------------------------------------
create view public.pet_status
with (security_invoker = true) as
select
  p.couple_id, p.status, p.species, p.name, p.proposed_by, p.adopted_at,
  s.hunger, s.happiness, s.energy,
  coalesce(p.sleeping_until > now(), false) as is_sleeping,
  p.sleeping_until,
  case
    when p.sleeping_until > now() then 'dormindo'
    when s.hunger < 30    then 'com_fome'
    when s.energy < 25    then 'sonolento'
    when s.happiness < 35 then 'tristinho'
    when s.happiness >= 70 then 'feliz'
    else 'tranquilo'
  end as mood,
  p.last_fed_at    + private.cooldown('feed')  as feed_ready_at,
  p.last_played_at + private.cooldown('play')  as play_ready_at,
  p.last_petted_at + private.cooldown('pet')   as pet_ready_at,
  p.last_slept_at  + private.cooldown('sleep') as sleep_ready_at,
  now() as server_now
from public.pets p
cross join lateral private.pet_now(p) s;

create view public.cactus_status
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
  now() as server_now
from public.cacti k;

-- ---------------------------------------------------------------------
-- Cacto automático para cada casal (existentes e futuros)
-- ---------------------------------------------------------------------
create or replace function private.create_cactus_for_couple()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.cacti (couple_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger couples_create_cactus
  after insert on public.couples
  for each row execute function private.create_cactus_for_couple();

insert into public.cacti (couple_id)
select id from public.couples
on conflict do nothing;

-- ---------------------------------------------------------------------
-- Privilégios: cliente só LÊ. Nenhum INSERT/UPDATE/DELETE direto.
-- ---------------------------------------------------------------------
revoke all on public.pets, public.cacti, public.care_log from anon, authenticated;
revoke all on public.pet_status, public.cactus_status from anon, authenticated;
grant select on public.pets, public.cacti, public.care_log to authenticated;
grant select on public.pet_status, public.cactus_status to authenticated;

-- Funções privadas: ninguém de fora executa, exceto as usadas dentro das views.
revoke all on function private.cooldown(text)            from public, anon;
revoke all on function private.clamp100(numeric)          from public, anon;
revoke all on function private.pet_now(public.pets)       from public, anon;
revoke all on function private.cactus_stage(int)          from public, anon;
revoke all on function private.log_care(uuid, text)       from public, anon, authenticated;
revoke all on function private.result(boolean, text, timestamptz) from public, anon, authenticated;
revoke all on function private.require_couple()           from public, anon, authenticated;
revoke all on function private.pet_action(text)           from public, anon, authenticated;
revoke all on function private.create_cactus_for_couple() from public, anon, authenticated;
grant execute on function private.cooldown(text)      to authenticated;
grant execute on function private.clamp100(numeric)    to authenticated;
grant execute on function private.pet_now(public.pets) to authenticated;
grant execute on function private.cactus_stage(int)    to authenticated;

-- RPCs públicas: só usuários logados (e elas mesmas checam o casal).
revoke all on function public.propose_pet(text, text) from public, anon;
revoke all on function public.accept_pet()            from public, anon;
revoke all on function public.feed_pet()              from public, anon;
revoke all on function public.play_with_pet()         from public, anon;
revoke all on function public.cuddle_pet()            from public, anon;
revoke all on function public.put_pet_to_sleep()      from public, anon;
revoke all on function public.water_cactus()          from public, anon;
revoke all on function public.sun_cactus()            from public, anon;
grant execute on function public.propose_pet(text, text) to authenticated;
grant execute on function public.accept_pet()            to authenticated;
grant execute on function public.feed_pet()              to authenticated;
grant execute on function public.play_with_pet()         to authenticated;
grant execute on function public.cuddle_pet()            to authenticated;
grant execute on function public.put_pet_to_sleep()      to authenticated;
grant execute on function public.water_cactus()          to authenticated;
grant execute on function public.sun_cactus()            to authenticated;

-- ---------------------------------------------------------------------
-- RLS — leitura só do próprio casal; nenhuma política de escrita
-- ---------------------------------------------------------------------
alter table public.pets     enable row level security;
alter table public.cacti    enable row level security;
alter table public.care_log enable row level security;

create policy "pets: membros leem o pet do casal"
  on public.pets for select to authenticated
  using (private.is_couple_member(couple_id));

create policy "cacti: membros leem o cacto do casal"
  on public.cacti for select to authenticated
  using (private.is_couple_member(couple_id));

create policy "care_log: membros leem o histórico do casal"
  on public.care_log for select to authenticated
  using (private.is_couple_member(couple_id));

-- ---------------------------------------------------------------------
-- Realtime (postgres_changes respeita o RLS acima)
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.pets, public.cacti, public.care_log;
  end if;
end;
$$;
