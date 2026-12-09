-- =====================================================================
-- Nosso Cantinho — Fase 4: reforço de segurança (defesa em profundidade)
-- Onde rodar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Rode DEPOIS das migrations 1, 2 e 3. Pode rodar mais de uma vez sem problema.
--
-- Por padrão o Supabase dá ALL em toda tabela/função nova do schema public
-- para anon e authenticated. Nossas migrations já retiram isso tabela por
-- tabela; aqui fechamos a porta também para o que for criado NO FUTURO
-- (inclusive pelo Table Editor do painel): nasce fechado, e cada migration
-- precisa liberar explicitamente o mínimo necessário.
-- =====================================================================

-- 1) Padrões para objetos FUTUROS criados pelo papel postgres
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated;
-- O Postgres dá EXECUTE a PUBLIC em toda função nova; retiramos isso também.
alter default privileges for role postgres
  revoke execute on functions from public;

-- 2) Pente-fino no que JÁ existe: o visitante sem login não precisa de nada
--    no schema public (o login usa a API de Auth, não as tabelas).
revoke all on all tables    in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from anon, public;

-- As RPCs continuam liberadas só para quem está logado (já eram; reforçamos).
grant execute on function public.propose_pet(text, text)  to authenticated;
grant execute on function public.accept_pet()             to authenticated;
grant execute on function public.feed_pet()               to authenticated;
grant execute on function public.play_with_pet()          to authenticated;
grant execute on function public.cuddle_pet()             to authenticated;
grant execute on function public.put_pet_to_sleep()       to authenticated;
grant execute on function public.water_cactus()           to authenticated;
grant execute on function public.sun_cactus()             to authenticated;
grant execute on function public.set_mood(text, text)     to authenticated;
grant execute on function public.send_note(text, text)    to authenticated;
grant execute on function public.mark_note_read(bigint)   to authenticated;
grant execute on function public.delete_note(bigint)      to authenticated;

-- 3) Sequências de identidade: ninguém de fora mexe (os inserts são das RPCs)
revoke all on all sequences in schema public from authenticated;
