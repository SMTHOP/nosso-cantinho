-- =====================================================================
-- Nosso Cantinho — loja: onde gastar os corações
-- Onde rodar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Rode DEPOIS de 20261231001200_coracoes.sql. Pode rodar mais de uma vez.
-- Se rodar este de novo depois dos presentes, rode também 20270102001400_presentes.sql (saldo).
--
-- Regras:
--   * Saldo, compras e decoração são do casal: qualquer um compra e arruma.
--   * Cada item se compra uma vez e fica para sempre; trocar é de graça.
--   * Cada lugar da casinha (slot) mostra um item por vez.
--   * Preço e saldo são conferidos aqui, nunca no navegador.
-- =====================================================================

-- Catálogo. Nome e desenho de cada item ficam em src/lib/shop.ts e decor.tsx.
create table if not exists public.shop_items (
  id       text primary key,
  slot     text not null,
  price    int  not null check (price > 0),
  position int  not null
);

-- Para mudar um preço: edite aqui e rode de novo (quem já comprou não paga diferença).
insert into public.shop_items (id, slot, price, position) values
  ('parede_menta', 'parede', 120, 1),
  ('parede_listras', 'parede', 180, 2),
  ('parede_coracoes', 'parede', 240, 3),
  ('parede_floral', 'parede', 280, 4),
  ('parede_nuvens', 'parede', 320, 5),
  ('parede_estrelas', 'parede', 450, 6),
  ('piso_claro', 'piso', 120, 7),
  ('piso_escuro', 'piso', 160, 8),
  ('piso_xadrez', 'piso', 260, 9),
  ('piso_azulejo', 'piso', 260, 10),
  ('piso_grama', 'piso', 380, 11),
  ('vista_montanhas', 'vista', 300, 12),
  ('vista_praia', 'vista', 400, 13),
  ('vista_cerejeira', 'vista', 450, 14),
  ('vista_cidade', 'vista', 500, 15),
  ('cortina_azul', 'cortina', 100, 16),
  ('cortina_verde', 'cortina', 100, 17),
  ('cortina_amarela', 'cortina', 100, 18),
  ('cortina_poa', 'cortina', 180, 19),
  ('sofa_rosa', 'sofa', 250, 20),
  ('sofa_verde', 'sofa', 250, 21),
  ('sofa_caramelo', 'sofa', 350, 22),
  ('sofa_retro', 'sofa', 450, 23),
  ('sofa_nuvem', 'sofa', 700, 24),
  ('tapete_rosa', 'tapete', 120, 25),
  ('tapete_azul', 'tapete', 120, 26),
  ('tapete_arcoiris', 'tapete', 300, 27),
  ('tapete_margarida', 'tapete', 350, 28),
  ('tapete_coracao', 'tapete', 400, 29),
  ('quadro_relogio', 'quadro', 180, 30),
  ('quadro_polaroids', 'quadro', 260, 31),
  ('quadro_espelho', 'quadro', 300, 32),
  ('quadro_gatinho', 'quadro', 350, 33),
  ('quadro_neon', 'quadro', 650, 34),
  ('luminaria_papel', 'luminaria', 220, 35),
  ('luminaria_cogumelo', 'luminaria', 400, 36),
  ('luminaria_lua', 'luminaria', 600, 37),
  ('teto_bandeirinhas', 'teto', 160, 38),
  ('teto_plantas', 'teto', 240, 39),
  ('teto_luzinhas', 'teto', 350, 40),
  ('teto_estrelas', 'teto', 350, 41),
  ('canto_monstera', 'canto', 180, 42),
  ('canto_estante', 'canto', 300, 43),
  ('canto_bau', 'canto', 320, 44),
  ('canto_vitrola', 'canto', 500, 45),
  ('canto_aquario', 'canto', 650, 46),
  ('canto_lareira', 'canto', 1000, 47),
  ('frente_livros', 'frente', 90, 48),
  ('frente_bola', 'frente', 90, 49),
  ('frente_cesta', 'frente', 180, 50),
  ('frente_urso', 'frente', 280, 51),
  ('frente_violao', 'frente', 420, 52),
  ('frente_telescopio', 'frente', 750, 53),
  ('vaso_rosa', 'vaso', 80, 54),
  ('vaso_bolinhas', 'vaso', 130, 55),
  ('vaso_gatinho', 'vaso', 250, 56),
  ('vaso_ouro', 'vaso', 600, 57),
  ('cabeca_laco', 'cabeca', 120, 58),
  ('cabeca_flor', 'cabeca', 120, 59),
  ('cabeca_festa', 'cabeca', 180, 60),
  ('cabeca_boina', 'cabeca', 240, 61),
  ('cabeca_oculos', 'cabeca', 320, 62),
  ('cabeca_coroa', 'cabeca', 900, 63),
  ('pescoco_guizo', 'pescoco', 100, 64),
  ('pescoco_gravata', 'pescoco', 160, 65),
  ('pescoco_bandana', 'pescoco', 160, 66),
  ('pescoco_cachecol', 'pescoco', 240, 67)
on conflict (id) do update
  set slot = excluded.slot, price = excluded.price, position = excluded.position;

create table if not exists public.heart_purchases (
  couple_id  uuid not null references public.couples (id) on delete cascade,
  item_id    text not null references public.shop_items (id),
  buyer_id   uuid references auth.users (id) on delete set null,
  price      int  not null check (price > 0), -- quanto custou no dia da compra
  created_at timestamptz not null default now(),
  primary key (couple_id, item_id)
);

-- O que está em uso. item_id null = voltou ao original.
create table if not exists public.room_decor (
  couple_id  uuid not null references public.couples (id) on delete cascade,
  slot       text not null,
  item_id    text,
  updated_at timestamptz not null default now(),
  primary key (couple_id, slot),
  -- Só dá para usar o que o casal comprou.
  foreign key (couple_id, item_id) references public.heart_purchases (couple_id, item_id) on delete cascade
);

-- ---------------------------------------------------------------------
-- Saldo = ganhos − compras (mesma view de antes, agora com os gastos)
-- ---------------------------------------------------------------------
create or replace view public.heart_status
with (security_invoker = true) as
select
  c.id as couple_id,
  (coalesce((select sum(h.amount) from public.heart_earnings h where h.couple_id = c.id), 0)
   - coalesce((select sum(p.price) from public.heart_purchases p where p.couple_id = c.id), 0))::int as total,
  coalesce((
    select jsonb_agg(jsonb_build_object('user_id', h.user_id, 'action', h.action) order by h.id)
    from public.heart_earnings h
    where h.couple_id = c.id and h.day = private.heart_day()
  ), '[]'::jsonb) as today
from public.couples c;

-- ---------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------
-- Compra e já coloca na casinha.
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

  select coalesce((select sum(amount) from public.heart_earnings where couple_id = c), 0)
       - coalesce((select sum(price) from public.heart_purchases where couple_id = c), 0)
    into balance;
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

-- Troca o que está em uso num lugar; p_item null volta ao original.
create or replace function public.set_decor(p_slot text, p_item text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
begin
  if not exists (select 1 from public.shop_items where slot = p_slot and (p_item is null or id = p_item)) then
    return private.result(false, 'Esse item não serve nesse lugar.');
  end if;
  if p_item is not null
     and not exists (select 1 from public.heart_purchases where couple_id = c and item_id = p_item) then
    return private.result(false, 'Vocês ainda não têm esse item.');
  end if;

  insert into public.room_decor (couple_id, slot, item_id) values (c, p_slot, p_item)
  on conflict (couple_id, slot) do update set item_id = excluded.item_id, updated_at = now();
  return private.result(true, 'Prontinho, ficou lindo! ✨');
end;
$$;

-- ---------------------------------------------------------------------
-- Privilégios e RLS: o cliente só LÊ
-- ---------------------------------------------------------------------
alter table public.shop_items      enable row level security;
alter table public.heart_purchases enable row level security;
alter table public.room_decor      enable row level security;
revoke all on public.shop_items, public.heart_purchases, public.room_decor from public, anon, authenticated;
grant select on public.shop_items, public.heart_purchases, public.room_decor to authenticated;

drop policy if exists "shop_items: quem tem casal vê a loja" on public.shop_items;
create policy "shop_items: quem tem casal vê a loja"
  on public.shop_items for select to authenticated
  using ((select private.my_couple_id()) is not null);

drop policy if exists "heart_purchases: membros leem as compras do casal" on public.heart_purchases;
create policy "heart_purchases: membros leem as compras do casal"
  on public.heart_purchases for select to authenticated
  using (private.is_couple_member(couple_id));

drop policy if exists "room_decor: membros leem a decoração do casal" on public.room_decor;
create policy "room_decor: membros leem a decoração do casal"
  on public.room_decor for select to authenticated
  using (private.is_couple_member(couple_id));

revoke all on function public.buy_item(text)        from public, anon;
revoke all on function public.set_decor(text, text) from public, anon;
grant execute on function public.buy_item(text)        to authenticated;
grant execute on function public.set_decor(text, text) to authenticated;

-- Realtime: a casinha muda na hora para os dois.
do $$
declare
  t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['heart_purchases', 'room_decor'] loop
      if not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end;
$$;

-- Faz a API enxergar tudo na hora.
notify pgrst, 'reload schema';

select 'Pronto! A loja está aberta. 🛍️' as resultado;
