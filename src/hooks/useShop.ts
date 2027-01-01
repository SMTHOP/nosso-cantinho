import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ITEM_LABEL, type Decor, type Purchase, type ShopItem, type Slot } from '../lib/shop';

export interface ShopState {
  items: ShopItem[];
  /** Mais recente primeiro. */
  purchases: Purchase[];
  decor: Decor;
}

/** Loja, compras e decoração do casal. Fica null enquanto não houver dados. */
export function useShop(coupleId: string | undefined) {
  const [shop, setShop] = useState<ShopState | null>(null);

  const refresh = useCallback(async () => {
    const [items, purchases, decor] = await Promise.all([
      supabase.from('shop_items').select('id, slot, price').order('position'),
      supabase.from('heart_purchases').select('item_id, buyer_id, created_at').order('created_at', { ascending: false }),
      supabase.from('room_decor').select('slot, item_id').not('item_id', 'is', null),
    ]);
    if (items.error || purchases.error || decor.error) return; // mantém o que já está na tela
    setShop({
      items: (items.data as ShopItem[]).filter((i) => i.id in ITEM_LABEL), // só o que este app sabe desenhar
      purchases: purchases.data as Purchase[],
      decor: Object.fromEntries((decor.data as { slot: Slot; item_id: string }[]).map((d) => [d.slot, d.item_id])),
    });
  }, []);

  useEffect(() => {
    if (!coupleId) return;
    refresh();
    const filter = `couple_id=eq.${coupleId}`;
    const channel = supabase
      .channel(`loja:${coupleId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'heart_purchases', filter }, refresh)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'room_decor', filter }, refresh)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'room_decor', filter }, refresh)
      .subscribe();
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [coupleId, refresh]);

  return { shop, refresh };
}
