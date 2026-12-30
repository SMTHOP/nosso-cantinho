import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Affection } from '../lib/affection';

interface State {
  items: Affection[];
  total: number;
  ready: boolean;
  error: boolean;
}

const REFRESH_MS = 60_000; // rede de segurança se o Realtime cair

/** Carinhos do casal, do mais novo ao mais antigo, atualizados na hora. */
export function useAffections(coupleId: string | undefined) {
  const [state, setState] = useState<State>({ items: [], total: 0, ready: false, error: false });

  const refresh = useCallback(async () => {
    const { data, count, error } = await supabase
      .from('affections')
      .select('id, sender_id, kind, created_at, seen_at', { count: 'exact' })
      .order('id', { ascending: false })
      .limit(20);
    if (error) setState((s) => ({ ...s, error: true }));
    else setState({ items: (data ?? []) as Affection[], total: count ?? 0, ready: true, error: false });
  }, []);

  useEffect(() => {
    if (!coupleId) return;
    refresh();
    const filter = `couple_id=eq.${coupleId}`;
    const channel = supabase
      .channel(`carinhos:${coupleId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'affections', filter }, refresh)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'affections', filter }, refresh)
      .subscribe();
    const timer = window.setInterval(refresh, REFRESH_MS);
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      supabase.removeChannel(channel);
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [coupleId, refresh]);

  return { ...state, refresh };
}
