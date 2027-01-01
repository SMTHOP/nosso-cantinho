// Edge Function "avisar-bilhete": manda as notificações de bilhetinho, carinho e presente.
// Como publicar: Supabase → Edge Functions → Deploy a new function → Via Editor.
// Nome: avisar-bilhete. Não precisa cadastrar nenhum segredo.
//
// O aviso nunca leva o texto do bilhete. Quem chama só consegue avisar a
// própria pessoa parceira, e só se tiver acabado de mandar um bilhete ou carinho
// (ou de ver um carinho recebido).
import { createClient } from 'npm:@supabase/supabase-js@2.49.0';
import webpush from 'npm:web-push@3.6.7';

const SITE = 'https://nosso-cantinho-eight-hazel.vercel.app';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Device {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** Resposta das RPCs push_claim_affection* e push_claim_gift*. */
interface PartnerPush {
  name: string;
  kind: string;
  devices: Device[];
}

// [quem recebe lê "Fulano ...", quem mandou lê "Fulano viu ..."]
const AFFECTIONS: Record<string, [string, string]> = {
  abraco: ['te deu um abraço 🤗', 'o seu abraço 🤗'],
  beijo: ['te deu um beijo 💋', 'o seu beijo 💋'],
  cafune: ['te fez um cafuné 🥰', 'o seu cafuné 🥰'],
  maos: ['segurou a sua mão 🤝', 'que você segurou a mão 🤝'],
  colo: ['deitou no seu colo 😌', 'que você deitou no colo 😌'],
  cutucar: ['te cutucou 👉', 'a sua cutucada 👉'],
};

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });

function secretKey(): string {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  const fromNew = keys ? JSON.parse(keys).default : undefined;
  const key = fromNew ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) throw new Error('Chave do servidor não encontrada.');
  return key;
}

const admin = createClient(Deno.env.get('SUPABASE_URL')!, secretKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await admin.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T;
}

/** Chaves de envio: criadas uma única vez e guardadas no schema private. */
async function vapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
  type Keys = { publicKey: string; privateKey: string };
  const saved = await rpc<Keys | null>('push_keys_get_or_create');
  if (saved) return saved;
  const fresh = webpush.generateVAPIDKeys();
  return await rpc<Keys>('push_keys_get_or_create', { p_public: fresh.publicKey, p_private: fresh.privateKey });
}

async function sendTo(device: Device, payload: string, keys: { publicKey: string; privateKey: string }): Promise<boolean> {
  try {
    const req = webpush.generateRequestDetails(
      { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
      payload,
      { vapidDetails: { subject: SITE, ...keys }, TTL: 3 * 24 * 3600, urgency: 'high' },
    );
    const res = await fetch(req.endpoint, {
      method: 'POST',
      headers: req.headers as Record<string, string>,
      body: req.body,
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 404 || res.status === 410) await rpc('push_forget_device', { p_endpoint: device.endpoint });
    else if (!res.ok) console.error('push recusado', res.status, await res.text());
    else await res.body?.cancel();
    return res.ok;
  } catch (e) {
    console.error('falha ao enviar', e instanceof Error ? e.message : e);
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);

  try {
    // Quem está chamando? Confere a sessão com o Auth (não confia só no token).
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return json({ error: 'Acesso negado.' }, 401);

    const body = await req.json().catch(() => ({}));
    const keys = await vapidKeys();

    let devices: Device[];
    let text: string;
    let extra: Record<string, string> = {}; // o que o toque abre e com qual aviso ele se junta
    switch (body?.action) {
      case 'key':
        return json({ publicKey: keys.publicKey }); // só a pública sai daqui
      case 'note':
        devices = await rpc<Device[]>('push_claim_note', { p_user: data.user.id });
        text = 'Você recebeu um bilhetinho 💌';
        break;
      case 'affection':
      case 'affection-seen': {
        const seen = body.action === 'affection-seen';
        const push = await rpc<PartnerPush | null>(seen ? 'push_claim_affection_seen' : 'push_claim_affection', {
          p_user: data.user.id,
        });
        if (!push) return json({ devices: 0, sent: 0 });
        const [got, saw] = AFFECTIONS[push.kind] ?? ['te mandou um carinho 💕', 'o seu carinho 💕'];
        devices = push.devices;
        text = seen ? `${push.name} viu ${saw}` : `${push.name} ${got}`;
        extra = { path: '/carinhos', tag: seen ? 'carinho-visto' : 'carinho' };
        break;
      }
      case 'gift':
      case 'gift-opened': {
        const opened = body.action === 'gift-opened';
        const push = await rpc<PartnerPush | null>(opened ? 'push_claim_gift_opened' : 'push_claim_gift', { p_user: data.user.id });
        if (!push) return json({ devices: 0, sent: 0 });
        devices = push.devices;
        text = opened ? `${push.name} abriu o seu presente 🎀` : `${push.name} te mandou um presente 🎁`; // qual é, só abrindo
        extra = { path: '/presentes', tag: opened ? 'presente-aberto' : 'presente' };
        break;
      }
      case 'test':
        devices = await rpc<Device[]>('push_own_devices', { p_user: data.user.id });
        text = 'Tudo certo! É assim que os bilhetinhos e carinhos vão chegar 💌';
        break;
      default:
        return json({ error: 'Ação desconhecida.' }, 400);
    }

    const payload = JSON.stringify({ body: text, ...extra });
    const results = await Promise.all(devices.map((d) => sendTo(d, payload, keys)));
    return json({ devices: devices.length, sent: results.filter(Boolean).length });
  } catch (e) {
    console.error(e);
    return json({ error: 'Não foi possível enviar o aviso.' }, 500);
  }
});
