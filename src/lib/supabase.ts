import { createClient } from '@supabase/supabase-js';

// Apenas a URL e a chave PÚBLICA (publishable/anon) chegam ao navegador.
// A segurança real fica no Postgres (RLS + funções RPC), nunca no cliente.
const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error(
    'Faltam VITE_SUPABASE_URL ou VITE_SUPABASE_PUBLISHABLE_KEY. Copie .env.example para .env.local e preencha.',
  );
}

// Trava de segurança: se alguém colar por engano a chave secreta/service_role,
// o app se recusa a iniciar em vez de expor a chave no bundle.
if (publishableKey.startsWith('sb_secret_') || looksLikeServiceRoleJwt(publishableKey)) {
  throw new Error('A chave configurada parece ser a service_role/secret. Use somente a chave pública.');
}

export const supabase = createClient(url, publishableKey, {
  auth: {
    persistSession: true, // sessão guardada pelo SDK (localStorage)
    autoRefreshToken: true,
    detectSessionInUrl: false, // não usamos links mágicos nem OAuth
  },
});

function looksLikeServiceRoleJwt(key: string): boolean {
  const parts = key.split('.');
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload?.role === 'service_role';
  } catch {
    return false;
  }
}
