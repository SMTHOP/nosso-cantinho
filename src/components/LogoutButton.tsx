import { useState } from 'react';
import { supabase } from '../lib/supabase';

export function LogoutButton() {
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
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
