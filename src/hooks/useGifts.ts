import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { GIFTS, type Gift, type GiftKind } from '../lib/gifts';

export interface GiftState {
  prices: Partial<Record<GiftKind, number>>;
  /** Do mais novo ao mais antigo. */
  items: Gift[];
  hasMore: boolean;
  /** Quantos de cada presente já foram abertos, por quem mandou. */
  shelf: { sender_id: string; kind: GiftKind; total: number }[];
}

const PAGE = 30;
const REFRESH_MS = 60_000; // rede de segurança se o Realtime cair

/** Presentes do casal. Fica null enquanto não houver dados. */
export function useGifts(coupleId: string | undefined) {
  const [gifts, setGifts] = useState<GiftState | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const refresh = useCallback(async () => {
    const [list, shelf, prices] = await Promise.all([
      supabase
        .from('gifts')
        .select('id, sender_id, kind, message, created_at, opened_at')
        .order('id', { ascending: false })
        .limit(limit + 1), // um a mais só para saber se há outra página
      supabase.from('gift_shelf').select('sender_id, kind, total'),
      supabase.from('gift_prices').select('kind, price'),
    ]);
    if (list.error || shelf.error || prices.error) return; // mantém o que já está na tela
    const rows = list.data as Gift[];
    setGifts({
      prices: Object.fromEntries((prices.data as { kind: GiftKind; price: number }[]).map((p) => [p.kind, p.price])),
      items: rows.slice(0, limit).filter((g) => g.kind in GIFTS),
      hasMore: rows.length > limit,
      shelf: (shelf.data as GiftState['shelf']).filter((g) => g.kind in GIFTS),
    });
  }, [limit]);

  useEffect(() => {
    if (!coupleId) return;
    refresh();
    const filter = `couple_id=eq.${coupleId}`;
    const channel = supabase
      .channel(`presentes:${coupleId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'gifts', filter }, refresh)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'gifts', filter }, refresh)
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

  const loadMore = useCallback(() => setLimit((n) => n + PAGE), []);
  return { gifts, refresh, loadMore };
}
