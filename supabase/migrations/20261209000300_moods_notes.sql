-- =====================================================================
-- Nosso Cantinho — Fase 3: humor do dia e bilhetinhos
-- Onde rodar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Rode DEPOIS das migrations das Fases 1 e 2. Rode uma vez só.
--
-- Mesmo padrão das fases anteriores: o cliente só LÊ; toda escrita passa por
-- RPC, que define autor e casal no servidor (o cliente não escolhe user_id).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------

-- Humor atual de cada pessoa (uma linha por usuário, sobrescrita a cada mudança).
-- "Do dia" é decidido na tela: se set_at não é de hoje, aparece como antigo.
create table public.moods (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  couple_id  uuid not null references public.couples (id) on delete cascade,
  emoji      text not null,
  phrase     text check (phrase is null or char_length(phrase) between 1 and 60),
  set_at     timestamptz not null default now()
);
create index moods_couple_idx on public.moods (couple_id);

-- Bilhetinhos: cartinhas curtas de um para o outro.
create table public.notes (
  id         bigint generated always as identity primary key,
  couple_id  uuid not null references public.couples (id) on delete cascade,
  author_id  uuid not null references auth.users (id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 280),
  paper      text not null default 'rosa' check (paper in ('rosa', 'creme', 'azul', 'verde')),
  created_at timestamptz not null default now(),
  read_at    timestamptz -- quando a outra pessoa abriu
);
create index notes_couple_id_idx on public.notes (couple_id, id desc);

-- Emojis permitidos no humor (lista fechada: nada de texto arbitrário no campo).
create or replace function private.allowed_mood_emojis()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['😊','🥰','🤩','🥳','😌','😴','🤔','🫠','😢','😤','😰','🤒'];
$$;

-- ---------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------
create or replace function public.set_mood(p_emoji text, p_phrase text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
  clean text := nullif(btrim(coalesce(p_phrase, '')), '');
begin
  if not (p_emoji = any (private.allowed_mood_emojis())) then
    return private.result(false, 'Escolha um dos emojis da lista.');
  end if;
  if clean is not null and char_length(clean) > 60 then
    return private.result(false, 'A frase pode ter até 60 letras.');
  end if;

  insert into public.moods (user_id, couple_id, emoji, phrase, set_at)
  values (auth.uid(), c, p_emoji, clean, now())
  on conflict (user_id) do update
    set couple_id = excluded.couple_id, emoji = excluded.emoji,
        phrase = excluded.phrase, set_at = now();

  return private.result(true, 'Humor atualizado ' || p_emoji);
end;
$$;

create or replace function public.send_note(p_body text, p_paper text default 'rosa')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
  clean text := btrim(coalesce(p_body, ''));
  recent int;
begin
  if char_length(clean) = 0 then
    return private.result(false, 'Escreva alguma coisinha. ✍️');
  end if;
  if char_length(clean) > 280 then
    return private.result(false, 'O bilhetinho pode ter até 280 letras.');
  end if;
  if p_paper not in ('rosa', 'creme', 'azul', 'verde') then
    p_paper := 'rosa';
  end if;

  -- Freio anti-enxurrada (cliques repetidos): no máximo 5 por minuto.
  select count(*) into recent
  from public.notes n
  where n.author_id = auth.uid() and n.created_at > now() - interval '1 minute';
  if recent >= 5 then
    return private.result(false, 'Devagarinho! Espera um minutinho para mandar outro. 💌');
  end if;

  insert into public.notes (couple_id, author_id, body, paper) values (c, auth.uid(), clean, p_paper);
  return private.result(true, 'Bilhetinho entregue! 💌');
end;
$$;

-- Só quem RECEBEU pode marcar como lido.
create or replace function public.mark_note_read(p_note_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
begin
  update public.notes
     set read_at = now()
   where id = p_note_id
     and couple_id = c
     and author_id <> auth.uid()
     and read_at is null;
  return private.result(true, 'ok');
end;
$$;

-- Só quem ESCREVEU pode apagar o próprio bilhete.
create or replace function public.delete_note(p_note_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid := private.require_couple();
begin
  delete from public.notes
   where id = p_note_id and couple_id = c and author_id = auth.uid();
  if not found then
    return private.result(false, 'Só dá para apagar bilhetes que você escreveu.');
  end if;
  return private.result(true, 'Bilhete apagado.');
end;
$$;

-- ---------------------------------------------------------------------
-- Privilégios: cliente só LÊ
-- ---------------------------------------------------------------------
revoke all on public.moods, public.notes from anon, authenticated;
grant select on public.moods, public.notes to authenticated;

revoke all on function private.allowed_mood_emojis() from public, anon, authenticated;

revoke all on function public.set_mood(text, text)     from public, anon;
revoke all on function public.send_note(text, text)    from public, anon;
revoke all on function public.mark_note_read(bigint)   from public, anon;
revoke all on function public.delete_note(bigint)      from public, anon;
grant execute on function public.set_mood(text, text)   to authenticated;
grant execute on function public.send_note(text, text)  to authenticated;
grant execute on function public.mark_note_read(bigint) to authenticated;
grant execute on function public.delete_note(bigint)    to authenticated;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.moods enable row level security;
alter table public.notes enable row level security;

create policy "moods: membros leem humores do casal"
  on public.moods for select to authenticated
  using (private.is_couple_member(couple_id));

create policy "notes: membros leem bilhetes do casal"
  on public.notes for select to authenticated
  using (private.is_couple_member(couple_id));

-- ---------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------
-- O app assina só INSERT/UPDATE (que respeitam o RLS). Eventos de DELETE no
-- Realtime não são filtrados pelo RLS (trazem só o id), então não os usamos:
-- um bilhete apagado some do outro lado na próxima atualização (até 1 min).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.moods, public.notes;
  end if;
end;
$$;
