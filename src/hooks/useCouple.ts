import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import type { Couple, Profile } from '../lib/types';

interface CoupleState {
  loading: boolean;
  error: string | null;
  me: Profile | null;
  partner: Profile | null;
  couple: Couple | null;
}

/**
 * Carrega o casal do usuário logado. Graças ao RLS, o SELECT só devolve
 * perfis do próprio casal — não precisamos (nem devemos) filtrar no cliente
 * por segurança; o filtro aqui é só para separar "eu" de "parceiro(a)".
 */
export function useCouple(): CoupleState & { setMyAvatar: (avatar: unknown) => void } {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [state, setState] = useState<CoupleState>({
    loading: true,
    error: null,
    me: null,
    partner: null,
    couple: null,
  });

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    async function load() {
      const [profilesRes, coupleRes] = await Promise.all([
        supabase.from('profiles').select('*'),
        supabase.from('couples').select('id, name, created_at').maybeSingle(),
      ]);
      if (cancelled) return;

      const error = profilesRes.error ?? coupleRes.error;
      if (error) {
        // Falha ao só atualizar (ex.: sem internet): mantém o que já está na tela.
        setState((s) => s.me ? s : { loading: false, error: 'Não foi possível carregar a casinha.', me: null, partner: null, couple: null });
        return;
      }

      const profiles = (profilesRes.data ?? []) as Profile[];
      setState({
        loading: false,
        error: null,
        me: profiles.find((p) => p.id === userId) ?? null,
        partner: profiles.find((p) => p.id !== userId) ?? null,
        couple: (coupleRes.data as Couple | null) ?? null,
      });
    }

    load();
    // Ao voltar para o app, busca o avatar novo da outra pessoa.
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [userId]);

  const setMyAvatar = useCallback((avatar: unknown) => setState((s) => (s.me ? { ...s, me: { ...s.me, avatar } } : s)), []);

  return { ...state, setMyAvatar };
}
