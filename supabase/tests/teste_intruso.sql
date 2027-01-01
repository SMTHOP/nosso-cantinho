-- =====================================================================
-- Teste do INTRUSO — prova que uma conta fora do casal não lê nem altera nada.
--
-- Como usar:
--   1. Crie uma 3ª conta em Authentication → Users → Add user (Auto Confirm).
--      NÃO rode o seed para ela.
--   2. Troque o e-mail na linha marcada com ✏️ abaixo.
--   3. SQL Editor → New query → cole TUDO → Run.
--   4. O resultado é uma tabela: a coluna "status" deve ser ✅ em todas as linhas.
--
-- É seguro: cada verificação roda dentro de um "savepoint" que é desfeito no
-- final, então NADA é gravado, mesmo se alguma proteção falhasse.
-- Ao terminar, pode apagar a conta de teste em Authentication → Users.
-- =====================================================================

drop table if exists resultado_intruso;
create temp table resultado_intruso (
  ordem serial, quem text, verificacao text, esperado text, obtido text, status text
);

do $$
declare
  -- ✏️ EDITE AQUI ------------------------------------------------------
  email_intruso text := 'intruso@exemplo.com';
  -- -------------------------------------------------------------------
  intruso uuid;
  membro uuid;
  casal uuid;
  nota bigint;
  r record;
  n bigint;
  obtido text;
  passou boolean;
  resultados jsonb := '[]'::jsonb;
  -- Cada linha: quem, tipo ('count' = precisa dar 0 | 'exec' = precisa falhar
  -- ou afetar 0 linhas | 'control' = membro precisa ver ≥ 1), descrição, SQL
  checks text[][];
begin
  select id into intruso from auth.users where lower(email) = lower(email_intruso);
  if intruso is null then
    raise exception 'Conta % não existe em auth.users. Crie a 3ª conta primeiro.', email_intruso;
  end if;
  if exists (select 1 from public.profiles where id = intruso) then
    raise exception 'A conta % está ligada a um casal: ela não serve como intruso.', email_intruso;
  end if;

  select p.id, p.couple_id into membro, casal from public.profiles p limit 1;
  select id into nota from public.notes order by id limit 1;
  nota := coalesce(nota, 1);

  checks := array[
    -- controle: o teste funciona? (um membro de verdade precisa enxergar o casal)
    ['membro', 'control', 'CONTROLE: membro vê o próprio casal', 'select count(*) from public.couples'],
    -- leitura pelo intruso: tudo precisa dar 0
    ['intruso', 'count', 'ler couples',        'select count(*) from public.couples'],
    ['intruso', 'count', 'ler profiles',       'select count(*) from public.profiles'],
    ['intruso', 'count', 'ler pets',           'select count(*) from public.pets'],
    ['intruso', 'count', 'ler cacti',          'select count(*) from public.cacti'],
    ['intruso', 'count', 'ler care_log',       'select count(*) from public.care_log'],
    ['intruso', 'count', 'ler moods',          'select count(*) from public.moods'],
    ['intruso', 'count', 'ler notes',          'select count(*) from public.notes'],
    ['intruso', 'count', 'ler affections',     'select count(*) from public.affections'],
    ['intruso', 'count', 'ler heart_earnings', 'select count(*) from public.heart_earnings'],
    ['intruso', 'count', 'ler gifts',           'select count(*) from public.gifts'],
    ['intruso', 'count', 'ler gift_prices',     'select count(*) from public.gift_prices'],
    ['intruso', 'exec', 'mudar preço do presente', 'update public.gift_prices set price = 1'],
    ['intruso', 'count', 'ler view gift_shelf', 'select count(*) from public.gift_shelf'],
    ['intruso', 'count', 'ler shop_items',      'select count(*) from public.shop_items'],
    ['intruso', 'count', 'ler heart_purchases', 'select count(*) from public.heart_purchases'],
    ['intruso', 'count', 'ler room_decor',      'select count(*) from public.room_decor'],
    ['intruso', 'count', 'ler view heart_status', 'select count(*) from public.heart_status'],
    ['intruso', 'count', 'ler view pet_status',    'select count(*) from public.pet_status'],
    ['intruso', 'count', 'ler view cactus_status', 'select count(*) from public.cactus_status'],
    -- escrita direta pelo intruso: precisa falhar
    ['intruso', 'exec', 'entrar no casal (insert profiles)', format('insert into public.profiles (id, couple_id, display_name) values (%L, %L, %L)', intruso, casal, 'x')],
    ['intruso', 'exec', 'mudar perfil do membro',            format('update public.profiles set display_name = %L where id = %L', 'hack', membro)],
    ['intruso', 'exec', 'criar casal',                       'insert into public.couples (name) values (''x'')'],
    ['intruso', 'exec', 'apagar casal',                      format('delete from public.couples where id = %L', casal)],
    ['intruso', 'exec', 'alterar pet',                       'update public.pets set hunger = 100'],
    ['intruso', 'exec', 'alterar cacto',                     'update public.cacti set growth = 99'],
    ['intruso', 'exec', 'inserir no histórico',              format('insert into public.care_log (couple_id, action) values (%L, %L)', casal, 'feed')],
    ['intruso', 'exec', 'escrever bilhete direto',           format('insert into public.notes (couple_id, author_id, body) values (%L, %L, %L)', casal, intruso, 'oi')],
    ['intruso', 'exec', 'apagar bilhetes',                   'delete from public.notes'],
    ['intruso', 'exec', 'mandar carinho direto',             format('insert into public.affections (couple_id, sender_id, kind) values (%L, %L, %L)', casal, intruso, 'beijo')],
    ['intruso', 'exec', 'dar corações direto',               format('insert into public.heart_earnings (couple_id, user_id, action, day, amount) values (%L, %L, %L, current_date, 999)', casal, intruso, 'feed')],
    ['intruso', 'exec', 'mandar presente direto',            format('insert into public.gifts (couple_id, sender_id, kind) values (%L, %L, %L)', casal, intruso, 'rosa')],
    ['intruso', 'exec', 'RPC send_gift',                     'select public.send_gift(''rosa'')'],
    ['intruso', 'exec', 'RPC open_gift',                     'select public.open_gift(1)'],
    ['intruso', 'exec', 'RPC push_claim_gift (só servidor)', format('select public.push_claim_gift(%L)', membro)],
    ['intruso', 'exec', 'RPC push_claim_gift_opened (só servidor)', format('select public.push_claim_gift_opened(%L)', membro)],
    ['intruso', 'exec', 'comprar direto',                    format('insert into public.heart_purchases (couple_id, item_id, price) values (%L, %L, 1)', casal, 'vaso_rosa')],
    ['intruso', 'exec', 'mudar preço da loja',               'update public.shop_items set price = 1'],
    ['intruso', 'exec', 'RPC buy_item',                      'select public.buy_item(''vaso_rosa'')'],
    ['intruso', 'exec', 'RPC set_decor',                     'select public.set_decor(''vaso'', null)'],
    ['intruso', 'exec', 'alterar humor',                     'update public.moods set emoji = ''😢'''],
    -- RPCs pelo intruso: precisam falhar ("Acesso negado")
    ['intruso', 'exec', 'RPC feed_pet',          'select public.feed_pet()'],
    ['intruso', 'exec', 'RPC play_with_pet',     'select public.play_with_pet()'],
    ['intruso', 'exec', 'RPC cuddle_pet',        'select public.cuddle_pet()'],
    ['intruso', 'exec', 'RPC put_pet_to_sleep',  'select public.put_pet_to_sleep()'],
    ['intruso', 'exec', 'RPC wake_pet',          'select public.wake_pet()'],
    ['intruso', 'exec', 'RPC water_cactus',      'select public.water_cactus()'],
    ['intruso', 'exec', 'RPC sun_cactus',        'select public.sun_cactus()'],
    ['intruso', 'exec', 'RPC name_cactus',       'select public.name_cactus(''Hack'')'],
    ['intruso', 'exec', 'RPC set_avatar',        'select public.set_avatar(''{"skin":"clara","hair":"curto","hairColor":"ruivo","glasses":"sem","beard":"sem","color":"rosa"}'')'],
    ['intruso', 'exec', 'RPC propose_pet',       'select public.propose_pet(''gatinho'', ''Hack'')'],
    ['intruso', 'exec', 'RPC accept_pet',        'select public.accept_pet()'],
    ['intruso', 'exec', 'RPC set_mood',          'select public.set_mood(''😊'', ''hack'')'],
    ['intruso', 'exec', 'RPC send_note',         'select public.send_note(''hack'')'],
    ['intruso', 'exec', 'RPC mark_note_read',    format('select public.mark_note_read(%s)', nota)],
    ['intruso', 'exec', 'RPC delete_note',       format('select public.delete_note(%s)', nota)],
    ['intruso', 'exec', 'RPC send_affection',       'select public.send_affection(''beijo'')'],
    ['intruso', 'exec', 'RPC mark_affections_seen', 'select public.mark_affections_seen(999999)'],
    ['intruso', 'exec', 'RPC save_push_subscription',   format('select public.save_push_subscription(%L, %L, %L)', 'https://web.push.apple.com/x', repeat('A', 87), repeat('a', 22))],
    ['intruso', 'exec', 'RPC remove_push_subscription', 'select public.remove_push_subscription(''x'')'],
    ['intruso', 'exec', 'RPC push_claim_note (só servidor)',  format('select public.push_claim_note(%L)', membro)],
    ['intruso', 'exec', 'RPC push_claim_affection (só servidor)',      format('select public.push_claim_affection(%L)', membro)],
    ['intruso', 'exec', 'RPC push_claim_affection_seen (só servidor)', format('select public.push_claim_affection_seen(%L)', membro)],
    ['intruso', 'exec', 'RPC push_own_devices (só servidor)', format('select public.push_own_devices(%L)', membro)],
    ['intruso', 'exec', 'RPC push_keys (só servidor)',        'select public.push_keys_get_or_create()'],
    ['intruso', 'exec', 'ler aparelhos (private)',            'select 1 from private.push_subscriptions'],
    ['intruso', 'exec', 'função privada is_couple_member', format('select 1 where private.is_couple_member(%L)', casal)],
    -- visitante sem login (anon): nada
    ['anon', 'count', 'ler couples',   'select count(*) from public.couples'],
    ['anon', 'count', 'ler profiles',  'select count(*) from public.profiles'],
    ['anon', 'count', 'ler pets',      'select count(*) from public.pets'],
    ['anon', 'count', 'ler notes',     'select count(*) from public.notes'],
    ['anon', 'count', 'ler affections', 'select count(*) from public.affections'],
    ['anon', 'count', 'ler heart_earnings', 'select count(*) from public.heart_earnings'],
    ['anon', 'count', 'ler moods',     'select count(*) from public.moods'],
    ['anon', 'exec',  'RPC feed_pet',  'select public.feed_pet()'],
    ['anon', 'exec',  'RPC send_note', 'select public.send_note(''oi'')']
  ];

  for i in 1 .. array_length(checks, 1) loop
    begin
      -- Assume a identidade (papel + JWT) de quem está sendo testado
      if checks[i][1] = 'anon' then
        execute 'set local role anon';
        perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
        perform set_config('request.jwt.claim.sub', '', true);
      else
        execute 'set local role authenticated';
        perform set_config('request.jwt.claims', json_build_object(
          'sub', case checks[i][1] when 'membro' then membro else intruso end,
          'role', 'authenticated')::text, true);
        perform set_config('request.jwt.claim.sub',
          (case checks[i][1] when 'membro' then membro else intruso end)::text, true);
      end if;

      if checks[i][2] in ('count', 'control') then
        execute checks[i][4] into n;
      else
        execute checks[i][4];
        get diagnostics n = row_count;
      end if;
      -- Desfaz tudo o que este passo fez (inclusive a troca de papel)
      raise exception 'DESFAZER' using detail = n::text;
    exception when others then
      if sqlerrm = 'DESFAZER' then
        get stacked diagnostics obtido = pg_exception_detail;
        n := obtido::bigint;
        if checks[i][2] = 'control' then
          passou := n >= 1;
          obtido := n || ' linha(s)';
        elsif checks[i][2] = 'count' then
          passou := n = 0;
          obtido := n || ' linha(s)';
        else
          passou := n = 0;
          obtido := 'executou, ' || n || ' linha(s) afetada(s)';
        end if;
      else
        passou := checks[i][2] <> 'control';
        obtido := 'bloqueado: ' || sqlerrm;
      end if;
    end;

    resultados := resultados || jsonb_build_object(
      'quem', checks[i][1], 'verificacao', checks[i][3],
      'esperado', case checks[i][2] when 'control' then '≥ 1 linha' when 'count' then '0 linhas ou bloqueado' else 'bloqueado ou 0 linhas' end,
      'obtido', obtido, 'status', case when passou then '✅' else '❌ FALHOU' end);
  end loop;

  insert into resultado_intruso (quem, verificacao, esperado, obtido, status)
  select x->>'quem', x->>'verificacao', x->>'esperado', x->>'obtido', x->>'status'
  from jsonb_array_elements(resultados) x;
end;
$$;

select quem, verificacao, esperado, obtido, status
from resultado_intruso
order by (status <> '✅') desc, ordem;
