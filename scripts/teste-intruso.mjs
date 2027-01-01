// =====================================================================
// Teste de ponta a ponta do INTRUSO, pela internet, como um atacante faria:
// usa só a URL + chave pública (as mesmas que vão no site) e uma 3ª conta.
//
//   node scripts/teste-intruso.mjs
//
// Pede o e-mail e a senha da conta de teste (não guarda em lugar nenhum).
// Não altera nada no banco: todas as tentativas de escrita devem falhar.
// =====================================================================
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { createClient } from '@supabase/supabase-js';

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);
const URL_ = env.VITE_SUPABASE_URL;
const KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!URL_ || !KEY) throw new Error('Preencha .env.local antes (VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY).');

const TABLES = ['couples', 'profiles', 'pets', 'cacti', 'care_log', 'moods', 'notes', 'affections', 'heart_earnings', 'shop_items', 'heart_purchases', 'room_decor', 'gifts', 'gift_prices', 'gift_shelf', 'pet_status', 'cactus_status', 'heart_status'];
const RPCS = [
  ['feed_pet'], ['play_with_pet'], ['cuddle_pet'], ['put_pet_to_sleep'], ['water_cactus'], ['sun_cactus'],
  ['accept_pet'], ['propose_pet', { p_species: 'gatinho', p_name: 'Hack' }],
  ['set_mood', { p_emoji: '😊', p_phrase: 'hack' }], ['send_note', { p_body: 'hack' }],
  ['send_gift', { p_kind: 'rosa' }], ['open_gift', { p_gift_id: 1 }],
  ['buy_item', { p_item: 'vaso_rosa' }], ['set_decor', { p_slot: 'vaso', p_item: null }],
  ['mark_note_read', { p_note_id: 1 }], ['delete_note', { p_note_id: 1 }],
];

let ok = 0, fail = 0, unsure = 0;
const show = (status, quem, what, detail) => {
  if (status === 'ok') ok++; else if (status === 'fail') fail++; else unsure++;
  const icon = status === 'ok' ? '✅' : status === 'fail' ? '❌' : '⚠️ ';
  console.log(`${icon} [${quem}] ${what}${detail ? ` — ${detail}` : ''}`);
};

// "Bloqueado" só conta se o PRÓPRIO banco recusou (código 42501). Erro de rede
// ou outro erro qualquer vira ⚠️ (inconclusivo), nunca ✅.
const label = (error) => (deniedByDb(error) ? `bloqueado: ${error.message}` : `inconclusivo: ${error.message}`);
const deniedByDb = (error) => error && (error.code === '42501' || /permission denied|Acesso negado/i.test(error.message));

async function probe(client, quem) {
  for (const t of TABLES) {
    const { data, error } = await client.from(t).select('*').limit(5);
    if (!error) show(data.length === 0 ? 'ok' : 'fail', quem, `ler ${t}`, `${data.length} linha(s)`);
    else show(deniedByDb(error) ? 'ok' : 'unsure', quem, `ler ${t}`, label(error));
  }
  for (const [fn, args] of RPCS) {
    const { data, error } = await client.rpc(fn, args);
    if (!error) show('fail', quem, `RPC ${fn}`, `executou: ${JSON.stringify(data)}`);
    else show(deniedByDb(error) ? 'ok' : 'unsure', quem, `RPC ${fn}`, label(error));
  }
  const upd = await client.from('pets').update({ hunger: 100 }).neq('species', 'x').select();
  if (!upd.error) show(upd.data.length === 0 ? 'ok' : 'fail', quem, 'UPDATE direto em pets', `${upd.data.length} linha(s)`);
  else show(deniedByDb(upd.error) ? 'ok' : 'unsure', quem, 'UPDATE direto em pets', label(upd.error));

  const buckets = await client.storage.listBuckets();
  if (buckets.error) {
    const network = /fetch failed|network|ECONN|ENOTFOUND/i.test(buckets.error.message);
    show(network ? 'unsure' : 'ok', quem, 'listar buckets do Storage', network ? `erro de rede: ${buckets.error.message}` : `bloqueado: ${buckets.error.message}`);
  }
  else show(buckets.data.length === 0 ? 'ok' : 'fail', quem, 'listar buckets do Storage', `${buckets.data.length} bucket(s) visível(is)`);
}

const rl = createInterface({ input: process.stdin, output: process.stdout });
console.log(`\nProjeto: ${URL_}\n`);

// 1) Visitante sem login
console.log('— Visitante sem login (só com a chave pública) —');
await probe(createClient(URL_, KEY, { auth: { persistSession: false } }), 'anon');

// 2) Cadastro público precisa estar desligado
console.log('\n— Cadastro público —');
{
  const c = createClient(URL_, KEY, { auth: { persistSession: false } });
  const email = `teste-cadastro-${Date.now()}@example.com`;
  const { data, error } = await c.auth.signUp({ email, password: `Aa1!${crypto.randomUUID()}` });
  if (error && /signup.*(disabled|not allowed)/i.test(`${error.code} ${error.message}`)) show('ok', 'anon', 'criar conta nova', 'cadastro desligado');
  else if (error) show('unsure', 'anon', 'criar conta nova', `erro inesperado: ${error.message}`);
  else show('fail', 'anon', 'criar conta nova', `CONSEGUIU criar ${data.user?.email}: desligue os sign-ups e apague esse usuário`);
}

// 3) Terceira conta logada
console.log('\n— Conta intrusa logada —');
const email = await rl.question('E-mail da conta de teste (3ª conta, sem casal): ');
const password = await rl.question('Senha dessa conta: ');
const intruso = createClient(URL_, KEY, { auth: { persistSession: false } });
const login = await intruso.auth.signInWithPassword({ email: email.trim(), password });
if (login.error) {
  console.log(`\nNão consegui entrar com essa conta: ${login.error.message}`);
  process.exit(1);
}
await probe(intruso, 'intruso');

// 4) Realtime: o intruso escuta TODAS as tabelas enquanto você mexe no app
if (typeof globalThis.WebSocket === 'function') {
  const go = await rl.question('\nTestar o Realtime? Vou escutar por 30s como intruso; nesse tempo, faça ações no app com SUA conta (carinho, bilhete, humor). (s/n) ');
  if (go.trim().toLowerCase().startsWith('s')) {
    const seen = [];
    const ch = intruso.channel('espiao');
    for (const t of ['pets', 'cacti', 'care_log', 'moods', 'notes', 'affections', 'heart_earnings', 'heart_purchases', 'room_decor', 'gifts']) {
      ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, (p) => seen.push(`${t}:${p.eventType}`));
    }
    await new Promise((resolve) => ch.subscribe((s) => s === 'SUBSCRIBED' && resolve()));
    console.log('Escutando… pode mexer no app agora.');
    await new Promise((r) => setTimeout(r, 30_000));
    await intruso.removeChannel(ch);
    // DELETE do Realtime não passa pelo RLS e traz só o id: não conta como vazamento de conteúdo.
    const leaks = seen.filter((s) => !s.endsWith(':DELETE'));
    show(leaks.length === 0 ? 'ok' : 'fail', 'intruso', 'receber eventos do Realtime', `${leaks.length} evento(s) com conteúdo recebido(s)`);
  }
} else {
  show('unsure', 'intruso', 'Realtime', 'pulado: precisa do Node 22 ou mais novo');
}

await intruso.auth.signOut();
rl.close();
console.log(`\nResultado: ${ok} ✅   ${fail} ❌   ${unsure} ⚠️`);
console.log(fail ? 'Há falhas: me mande a saída completa.' : unsure ? 'Sem falhas, mas há itens inconclusivos: me mande a saída.' : 'Tudo bloqueado como deveria. 🔒');
process.exit(fail ? 1 : 0);
