// Tipos e textos do jogo. As REGRAS ficam no Postgres; aqui é só exibição.

export type Species = 'gatinho' | 'cachorrinho' | 'coelho' | 'hamster';
export type PetMood = 'dormindo' | 'com_fome' | 'sonolento' | 'tristinho' | 'feliz' | 'tranquilo';
export type PetAction = 'feed' | 'play' | 'pet' | 'sleep';
export type CactusStage = 'broto' | 'pequeno' | 'medio' | 'grande';
export type CactusThirst = 'encharcado' | 'hidratado' | 'pronto' | 'com_sede';
export type LogAction = PetAction | 'wake' | 'propose' | 'adopt' | 'water' | 'water_soggy' | 'sun';

export interface PetStatus {
  couple_id: string;
  status: 'proposed' | 'adopted';
  species: Species;
  name: string;
  proposed_by: string | null;
  hunger: number;
  happiness: number;
  energy: number;
  is_sleeping: boolean;
  sleeping_until: string | null;
  mood: PetMood;
  feed_ready_at: string | null;
  play_ready_at: string | null;
  pet_ready_at: string | null;
  sleep_ready_at: string | null;
  server_now: string;
}

export interface CactusStatus {
  couple_id: string;
  growth: number;
  good_streak: number;
  stage: CactusStage;
  has_flower: boolean;
  last_watered_at: string | null;
  is_soggy: boolean;
  soggy_until: string | null;
  in_sun: boolean;
  sun_ready_at: string | null;
  thirst: CactusThirst;
  water_ideal_from: string | null;
  server_now: string;
  name?: string | null;
}

export interface CareLogEntry {
  id: number;
  actor_id: string | null;
  action: LogAction;
  created_at: string;
}

export interface RpcResult {
  ok: boolean;
  message: string;
  ready_at?: string;
}

export const SPECIES: { id: Species; label: string; emoji: string }[] = [
  { id: 'gatinho', label: 'Gatinho', emoji: '🐱' },
  { id: 'cachorrinho', label: 'Cachorrinho', emoji: '🐶' },
  { id: 'coelho', label: 'Coelho', emoji: '🐰' },
  { id: 'hamster', label: 'Hamster', emoji: '🐹' },
];

export const MOOD_LABEL: Record<PetMood, string> = {
  dormindo: 'dormindo 💤',
  com_fome: 'com fominha 🍽️',
  sonolento: 'sonolento 🥱',
  tristinho: 'tristinho 🥺',
  feliz: 'feliz da vida ✨',
  tranquilo: 'tranquilo 🙂',
};

export const PET_ACTIONS: { id: PetAction; rpc: string; label: string; emoji: string; readyKey: keyof PetStatus }[] = [
  { id: 'feed', rpc: 'feed_pet', label: 'Alimentar', emoji: '🍖', readyKey: 'feed_ready_at' },
  { id: 'play', rpc: 'play_with_pet', label: 'Brincar', emoji: '🧶', readyKey: 'play_ready_at' },
  { id: 'pet', rpc: 'cuddle_pet', label: 'Carinho', emoji: '🤲', readyKey: 'pet_ready_at' },
  { id: 'sleep', rpc: 'put_pet_to_sleep', label: 'Dormir', emoji: '🌙', readyKey: 'sleep_ready_at' },
];

export const STAGE_LABEL: Record<CactusStage, string> = {
  broto: 'Brotinho',
  pequeno: 'Pequeno',
  medio: 'Médio',
  grande: 'Grandão',
};

// Pontos de crescimento em que cada estágio começa (espelha private.cactus_stage).
export const STAGE_THRESHOLDS: Record<CactusStage, number> = { broto: 0, pequeno: 3, medio: 7, grande: 12 };

export const THIRST_LABEL: Record<CactusThirst, string> = {
  encharcado: 'Encharcado 💦',
  hidratado: 'Hidratado 💚',
  pronto: 'Quer um golinho 💧',
  com_sede: 'Com sede 🥵',
};

/** Frase do histórico: "<nome> deu comidinha". */
export const LOG_TEXT: Record<LogAction, string> = {
  propose: 'sugeriu um pet',
  adopt: 'aceitou o pet 🎉',
  feed: 'deu comidinha 🍖',
  play: 'brincou com o pet 🧶',
  pet: 'fez carinho 🤲',
  sleep: 'colocou o pet pra dormir 🌙',
  wake: 'acordou o pet ☀️',
  water: 'regou o cacto 💧',
  water_soggy: 'regou demais o cacto 💦',
  sun: 'colocou o cacto no sol ☀️',
};

// ================= Fase 3: humor e bilhetinhos =================

export interface Mood {
  user_id: string;
  emoji: string;
  phrase: string | null;
  set_at: string;
}

export type Paper = 'rosa' | 'creme' | 'azul' | 'verde';

export interface Note {
  id: number;
  author_id: string;
  body: string;
  paper: Paper;
  created_at: string;
  read_at: string | null;
}

/** Mesma lista de private.allowed_mood_emojis() no banco. */
export const MOOD_EMOJIS: { emoji: string; label: string }[] = [
  { emoji: '😊', label: 'Feliz' },
  { emoji: '🥰', label: 'Apaixonado(a)' },
  { emoji: '🤩', label: 'Animado(a)' },
  { emoji: '🥳', label: 'Comemorando' },
  { emoji: '😌', label: 'Em paz' },
  { emoji: '😴', label: 'Com sono' },
  { emoji: '🤔', label: 'Pensativo(a)' },
  { emoji: '🫠', label: 'Derretendo' },
  { emoji: '😢', label: 'Tristinho(a)' },
  { emoji: '😤', label: 'Irritado(a)' },
  { emoji: '😰', label: 'Ansioso(a)' },
  { emoji: '🤒', label: 'Dodói' },
];

export const PAPERS: { id: Paper; label: string }[] = [
  { id: 'rosa', label: 'Rosa' },
  { id: 'creme', label: 'Creme' },
  { id: 'azul', label: 'Azul' },
  { id: 'verde', label: 'Verde' },
];
