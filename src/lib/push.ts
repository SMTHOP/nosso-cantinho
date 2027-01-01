import { supabase } from './supabase';

// Notificações de bilhetinho, carinho e presente (Web Push). O aviso sai da Edge Function
// "avisar-bilhete"; aqui o navegador só pede permissão e registra o aparelho.

export type PushState =
  | 'off' // dá para ligar
  | 'on'
  | 'denied' // bloqueada nas configurações do navegador
  | 'needs-install' // iPhone/iPad fora da Tela de Início
  | 'unsupported';

const FLAG = 'cantinho:avisos'; // este aparelho pediu para receber avisos
const FUNCTION = 'avisar-bilhete';

const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const isSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export function registerServiceWorker() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => undefined);
}

export async function getPushState(): Promise<PushState> {
  if (isIos() && !isInstalled()) return 'needs-install';
  if (!isSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted' || !localStorage.getItem(FLAG)) return 'off';
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) ? 'on' : 'off';
}

function toBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const raw = atob(base64url.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const sameKey = (a: ArrayBuffer | null | undefined, b: Uint8Array) =>
  !!a && a.byteLength === b.length && new Uint8Array(a).every((v, i) => v === b[i]);

/** Assina o push neste aparelho e guarda o endereço no servidor. */
async function subscribe(): Promise<{ ok: boolean; message: string }> {
  const { data, error } = await supabase.functions.invoke<{ publicKey: string }>(FUNCTION, { body: { action: 'key' } });
  if (error || !data?.publicKey) {
    return { ok: false, message: 'As notificações ainda não estão configuradas no servidor.' };
  }
  const key = toBytes(data.publicKey);
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (sub && !sameKey(sub.options.applicationServerKey, key)) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });

  const { endpoint, keys } = sub.toJSON();
  const saved = await supabase.rpc('save_push_subscription', {
    p_endpoint: endpoint,
    p_p256dh: keys?.p256dh,
    p_auth: keys?.auth,
  });
  if (saved.error) return { ok: false, message: 'Não foi possível ligar as notificações. Tenta de novo?' };
  return saved.data as { ok: boolean; message: string };
}

/** Precisa ser chamada direto do toque no botão (exigência do iPhone). */
export async function enablePush(): Promise<{ ok: boolean; message: string }> {
  try {
    if ((await Notification.requestPermission()) !== 'granted') {
      return { ok: false, message: 'Tudo bem! Sem permissão, os avisos ficam desligados.' };
    }
    const result = await subscribe();
    if (!result.ok) return result;
    localStorage.setItem(FLAG, '1');
    // Aviso de teste pelo caminho completo: se chegar, está tudo funcionando.
    const { data, error } = await supabase.functions.invoke<{ sent: number }>(FUNCTION, { body: { action: 'test' } });
    if (error || !data?.sent) return { ok: false, message: 'Ligadas, mas o aviso de teste não saiu. Tenta desligar e ligar.' };
    return result;
  } catch {
    return { ok: false, message: 'Não foi possível ligar as notificações neste aparelho.' };
  }
}

export async function disablePush(): Promise<void> {
  localStorage.removeItem(FLAG);
  if (!isSupported()) return;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await supabase.rpc('remove_push_subscription', { p_endpoint: sub.endpoint });
  await sub.unsubscribe();
}

/** Ao abrir o app: renova o registro (o navegador pode trocar o endereço). */
export async function refreshPush(): Promise<void> {
  if (!isSupported() || Notification.permission !== 'granted' || !localStorage.getItem(FLAG)) return;
  await subscribe().catch(() => undefined);
}

/** Avisa a outra pessoa. Se falhar, o recado já foi entregue: só não apita. */
export function notifyPartner(action: 'note' | 'affection' | 'affection-seen' | 'gift' | 'gift-opened'): void {
  supabase.functions.invoke(FUNCTION, { body: { action } }).catch(() => undefined);
}
