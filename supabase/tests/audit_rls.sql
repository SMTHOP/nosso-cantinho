-- =====================================================================
-- Auditoria rápida de RLS — rode no SQL Editor quando quiser conferir.
-- Somente leitura: não altera nada.
-- =====================================================================

-- 1) Tabelas do schema public e se o RLS está ativo (todas devem ser true)
select c.relname as tabela, c.relrowsecurity as rls_ativo
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p')
order by 1;

-- 2) Tabelas SEM RLS (deve voltar vazio)
select c.relname as tabela_sem_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity;

-- 3) Todas as políticas
select tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname in ('public', 'storage')
order by tablename, policyname;

-- 4) Políticas permissivas demais, tipo using (true) (deve voltar vazio)
select tablename, policyname, qual, with_check
from pg_policies
where schemaname = 'public'
  and (trim(coalesce(qual, '')) in ('true', '(true)')
       or trim(coalesce(with_check, '')) in ('true', '(true)'));

-- 5) O que o papel "anon" (não logado) consegue fazer em public (deve voltar vazio)
select table_name, privilege_type
from information_schema.role_table_grants
where grantee = 'anon' and table_schema = 'public';

-- 6) Membros por casal (nenhum pode passar de 2)
select couple_id, count(*) as membros
from public.profiles
group by couple_id
order by membros desc;

-- 7) Views do public: todas devem ter security_invoker=true (respeitam o RLS)
select c.relname as view, coalesce(c.reloptions::text, '') as opcoes,
       coalesce('security_invoker=true' = any (c.reloptions), false) as respeita_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'v'
order by 1;

-- 8) Funções do public que o "anon" pode executar (deve voltar vazio)
select p.proname as funcao
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute');

-- 9) Tabelas na publicação do Realtime
select tablename from pg_publication_tables where pubname = 'supabase_realtime' order by 1;
