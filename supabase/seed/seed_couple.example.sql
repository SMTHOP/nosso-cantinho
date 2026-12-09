-- =====================================================================
-- Seed do casal — rode UMA vez, depois de criar as duas contas no Auth.
--
-- Como usar:
--   1. Copie este arquivo para supabase/seed/seed_couple.sql (esse nome está
--      no .gitignore, então seus e-mails reais não vão parar no Git).
--   2. Troque os e-mails, apelidos e o nome do casal abaixo.
--   3. Supabase → SQL Editor → cole o conteúdo → Run.
--
-- O script falha (sem alterar nada) se algum e-mail não existir no Auth ou se
-- alguma das contas já estiver ligada a um casal.
-- =====================================================================
do $$
declare
  -- ✏️ EDITE AQUI ------------------------------------------------------
  email_a   text := 'pessoa1@exemplo.com';
  nome_a    text := 'Pessoa 1';
  email_b   text := 'pessoa2@exemplo.com';
  nome_b    text := 'Pessoa 2';
  nome_casa text := 'Nosso Cantinho';
  -- -------------------------------------------------------------------
  uid_a     uuid;
  uid_b     uuid;
  new_couple uuid;
begin
  select id into uid_a from auth.users where lower(email) = lower(email_a);
  select id into uid_b from auth.users where lower(email) = lower(email_b);

  if uid_a is null then raise exception 'Usuário % não encontrado em auth.users', email_a; end if;
  if uid_b is null then raise exception 'Usuário % não encontrado em auth.users', email_b; end if;
  if uid_a = uid_b then raise exception 'Os dois e-mails são da mesma conta'; end if;

  if exists (select 1 from public.profiles where id in (uid_a, uid_b)) then
    raise exception 'Alguma das contas já está ligada a um casal. Nada foi alterado.';
  end if;

  insert into public.couples (name) values (nome_casa) returning id into new_couple;

  insert into public.profiles (id, couple_id, display_name) values
    (uid_a, new_couple, nome_a),
    (uid_b, new_couple, nome_b);

  raise notice 'Casal % criado com sucesso ♥', new_couple;
end;
$$;
