import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { CactusStatus, CareLogEntry, Mood, Note, PetStatus, RpcResult } from '../lib/game';

interface HomeData {
  pet: PetStatus | null;
  cactus: CactusStatus | null;
  log: CareLogEntry[];
  moods: Mood[];
  notes: Note[];
  /** Diferença (ms) entre o relógio do servidor e o do aparelho. */
  clockOffset: number;
  loading: boolean;
  error: string | null;
}

const REFRESH_MS = 60_000; // os atributos decaem devagar; 1 min basta

/**
 * Lê o estado da casinha (views pet_status / cactus_status + histórico) e
 * mantém tudo atualizado via Realtime. O RLS garante que só chegam dados do
 * próprio casal; o filtro couple_id é só para economizar tráfego.
 */
export function useHome(coupleId: string | undefined) {
  const [data, setData] = useState<HomeData>({
    pet: null,
    cactus: null,
    log: [],
    moods: [],
    notes: [],
    clockOffset: 0,
    loading: true,
    error: null,
  });

  const refresh = useCallback(async () => {
    const [petRes, cactusRes, logRes, moodRes, notesRes] = await Promise.all([
      supabase.from('pet_status').select('*').maybeSingle(),
      supabase.from('cactus_status').select('*').maybeSingle(),
      supabase.from('care_log').select('id, actor_id, action, created_at').order('id', { ascending: false }).limit(8),
      supabase.from('moods').select('user_id, emoji, phrase, set_at'),
      supabase
        .from('notes')
        .select('id, author_id, body, paper, created_at, read_at')
        .order('id', { ascending: false })
        .limit(30),
    ]);

    const error = petRes.error ?? cactusRes.error ?? logRes.error ?? moodRes.error ?? notesRes.error;
    if (error) {
      setData((d) => ({ ...d, loading: false, error: 'Não foi possível atualizar a casinha.' }));
      return;
    }

    const pet = petRes.data as PetStatus | null;
    const cactus = cactusRes.data as CactusStatus | null;
    const serverNow = pet?.server_now ?? cactus?.server_now;
    setData({
      pet,
      cactus,
      log: (logRes.data ?? []) as CareLogEntry[],
      moods: (moodRes.data ?? []) as Mood[],
      notes: (notesRes.data ?? []) as Note[],
      clockOffset: serverNow ? Date.parse(serverNow) - Date.now() : 0,
      loading: false,
      error: null,
    });
  }, []);

  useEffect(() => {
    if (!coupleId) return;
    refresh();

    const filter = `couple_id=eq.${coupleId}`;
    const channel = supabase
      .channel(`casinha:${coupleId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pets', filter }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cacti', filter }, refresh)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'care_log', filter }, refresh)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'moods', filter }, refresh)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'moods', filter }, refresh)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notes', filter }, refresh)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'notes', filter }, refresh)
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

  /** Chama uma RPC do jogo e atualiza a tela em seguida. */
  const callRpc = useCallback(
    async (fn: string, args?: Record<string, unknown>): Promise<RpcResult> => {
      const { data: result, error } = await supabase.rpc(fn, args);
      if (error) return { ok: false, message: 'Algo deu errado. Tenta de novo?' };
      await refresh();
      return result as RpcResult;
    },
    [refresh],
  );

  return { ...data, refresh, callRpc };
}
