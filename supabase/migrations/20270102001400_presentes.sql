-- =====================================================================
-- Nosso Cantinho — presentes (um mimo com recado)
-- Onde rodar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Rode DEPOIS de 20270101001300_loja.sql. Pode rodar mais de uma vez.
--
-- Mesmo padrão dos bilhetes: o cliente só LÊ; toda escrita passa por RPC, que
-- define quem mandou e o casal no servidor. O presente sai do cofrinho do casal e fica guardado.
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

alter table public.gifts add column if not exists price int not null default 0 check (price >= 0); -- quanto custou no dia

-- Lista e preços (nome, recado e desenho: src/lib/gifts.ts e GiftArt.tsx).
-- Para mudar um preço: edite aqui e rode de novo.
create table if not exists public.gift_prices (
  kind  text primary key,
  price int  not null check (price > 0)
);
insert into public.gift_prices (kind, price) values
  ('rosa', 30), ('cafe', 30), ('cha', 30), ('trevo', 40), ('lua', 40), ('chocolate', 50),
  ('pombinha', 50), ('guardachuva', 50), ('urso', 80), ('bolo', 80), ('medalha', 80), ('buque', 100)
on conflict (kind) do update set price = excluded.price;

alter table public.gifts drop constraint if exists gifts_kind_check; -- versão anterior deste arquivo
alter table public.gifts drop constraint if exists gifts_kind_fkey;
alter table public.gifts add constraint gifts_kind_fkey foreign key (kind) references public.gift_prices (kind);

-- Estante: quantos de cada presente já foram abertos, por quem mandou.
create or replace view public.gift_shelf
with (security_invoker = true) as
select g.couple_id, g.sender_id, g.kind, count(*)::int as total
from public.gifts g
where g.opened_at is not null
group by g.couple_id, g.sender_id, g.kind;

-- ---------------------------------------------------------------------
-- Saldo = ganhos − compras − presentes
-- ---------------------------------------------------------------------
create or replace view public.heart_status
with (security_invoker = true) as
select
  c.id as couple_id,
  (coalesce((select sum(h.amount) from public.heart_earnings h where h.couple_id = c.id), 0)
   - coalesce((select sum(p.price) from public.heart_purchases p where p.couple_id = c.id), 0)
   - coalesce((select sum(g.price) from public.gifts g where g.couple_id = c.id), 0))::int as total,
  coalesce((
    select jsonb_agg(jsonb_build_object('user_id', h.user_id, 'action', h.action) order by h.id)
    from public.heart_earnings h
    where h.couple_id = c.id and h.day = private.heart_day()
  ), '[]'::jsonb) as today
from public.couples c;

-- Mesma conta, para as RPCs que gastam. Chame com a linha do casal travada.
create or replace function private.heart_balance(p_couple uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select (coalesce((select sum(amount) from public.heart_earnings where couple_id = p_couple), 0)
        - coalesce((select sum(price) from public.heart_purchases where couple_id = p_couple), 0)
        - coalesce((select sum(price) from public.gifts where couple_id = p_couple), 0))::int;
$$;

-- A loja passa a descontar também o que foi gasto em presentes.
create or replace function public.buy_item(p_item text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
  item public.shop_items;
  balance int;
begin
  select * into item from public.shop_items where id = p_item;
  if not found then
    return private.result(false, 'Esse item não está na loja.');
  end if;

  -- Uma compra por vez no casal: os dois comprando juntos não gastam o mesmo saldo.
  perform 1 from public.couples where id = c for update;

  if exists (select 1 from public.heart_purchases where couple_id = c and item_id = item.id) then
    return private.result(false, 'Vocês já têm esse item. 💗');
  end if;

  balance := private.heart_balance(c);
  if balance < item.price then
    return private.result(false, 'Faltam ' || (item.price - balance) || ' corações. Já já dá! 💗');
  end if;

  insert into public.heart_purchases (couple_id, item_id, buyer_id, price)
  values (c, item.id, auth.uid(), item.price);
  insert into public.room_decor (couple_id, slot, item_id) values (c, item.slot, item.id)
  on conflict (couple_id, slot) do update set item_id = excluded.item_id, updated_at = now();

  return private.result(true, 'É de vocês! Já está na casinha. 🛍️');
end;
$$;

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
  cost int;
  balance int;
begin
  select price into cost from public.gift_prices where kind = p_kind;
  if not found then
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

  -- Um gasto por vez no casal (a loja trava a mesma linha).
  perform 1 from public.couples where id = c for update;
  balance := private.heart_balance(c);
  if balance < cost then
    return private.result(false, 'Faltam ' || (cost - balance) || ' corações para esse presente. 💗');
  end if;

  insert into public.gifts (couple_id, sender_id, kind, message, price) values (c, auth.uid(), p_kind, clean, cost);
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
-- Corações: abrir presente também conta, uma vez por dia (mandar é gasto, não ganho)
-- ---------------------------------------------------------------------
create or replace function private.heart_value(p_action text)
returns int
language sql
immutable
set search_path = ''
as $$
  select case when p_action in (
    'feed', 'play', 'pet', 'sleep', 'wake', 'water', 'sun',
    'mood', 'note', 'read', 'open_gift',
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
  perform private.earn_heart(new.couple_id, auth.uid(), 'open_gift');
  return null;
end;
$$;

drop trigger if exists gifts_earn_heart on public.gifts; -- versão anterior deste arquivo
drop trigger if exists gifts_open_earn_heart on public.gifts;
create trigger gifts_open_earn_heart after update of opened_at on public.gifts
  for each row when (old.opened_at is null and new.opened_at is not null)
  execute function private.earn_heart_from_gift();

-- ---------------------------------------------------------------------
-- Privilégios e RLS: o cliente só LÊ
-- ---------------------------------------------------------------------
alter table public.gifts       enable row level security;
alter table public.gift_prices enable row level security;
revoke all on public.gifts, public.gift_prices, public.gift_shelf from public, anon, authenticated;
grant select on public.gifts, public.gift_prices, public.gift_shelf to authenticated;

drop policy if exists "gift_prices: quem tem casal vê os preços" on public.gift_prices;
create policy "gift_prices: quem tem casal vê os preços"
  on public.gift_prices for select to authenticated
  using ((select private.my_couple_id()) is not null);

drop policy if exists "gifts: membros leem presentes do casal" on public.gifts;
create policy "gifts: membros leem presentes do casal"
  on public.gifts for select to authenticated
  using (private.is_couple_member(couple_id));

revoke all on function public.send_gift(text, text) from public, anon;
revoke all on function public.open_gift(bigint)     from public, anon;
grant execute on function public.send_gift(text, text) to authenticated;
grant execute on function public.open_gift(bigint)     to authenticated;

revoke all on function private.heart_balance(uuid)         from public, anon, authenticated;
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
