import { useState } from 'react';
import { disablePush } from '../lib/push';
import { supabase } from '../lib/supabase';

export function LogoutButton() {
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    // Quem saiu não recebe mais avisos neste aparelho (sem travar se estiver offline).
    await Promise.race([disablePush().catch(() => undefined), new Promise((r) => setTimeout(r, 3000))]);
    // O AuthProvider percebe o SIGNED_OUT e o ProtectedRoute redireciona.
    await supabase.auth.signOut();
    setBusy(false);
  }

  return (
    <button type="button" className="btn btn-ghost" onClick={handleLogout} disabled={busy}>
      {busy ? 'Saindo…' : 'Sair'}
    </button>
  );
}
