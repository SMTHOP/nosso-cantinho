import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { HeartStatus } from '../lib/hearts';

const REFRESH_MS = 60_000; // rede de segurança do Realtime e virada do dia

/** Cofrinho de corações do casal. Fica null enquanto não houver dados. */
export function useHearts(coupleId: string | undefined) {
  const [hearts, setHearts] = useState<HeartStatus | null>(null);

  const refresh = useCallback(async () => {
    const { data } = await supabase.from('heart_status').select('total, today').maybeSingle();
    if (data) setHearts(data as HeartStatus); // se falhar, mantém o que já está na tela
  }, []);

  useEffect(() => {
    if (!coupleId) return;
    refresh();
    const channel = supabase
      .channel(`coracoes:${coupleId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'heart_earnings', filter: `couple_id=eq.${coupleId}` }, refresh)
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

  return { hearts, refresh };
}
