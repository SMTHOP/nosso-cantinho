import { AFFECTIONS, AFFECTION_KINDS, type AffectionKind } from './affection';

/** Espelha private.heart_value() no banco, que é quem credita os corações. */
export type HeartAction =
  | 'feed' | 'play' | 'pet' | 'sleep' | 'wake' | 'water' | 'sun'
  | 'mood' | 'note' | 'read' | 'gift' | 'open_gift'
  | AffectionKind;

/** Só para exibir: o valor que vale é o de private.heart_value() no banco. */
export const HEARTS_PER_ACTION = 20;

export interface HeartStatus {
  /** Saldo do casal: ganhos menos compras. */
  total: number;
  /** O que cada um já ganhou hoje (dia de Brasília). */
  today: { user_id: string; action: HeartAction }[];
}

interface HeartItem {
  id: HeartAction;
  emoji: string;
  label: string;
}

export const HEART_GROUPS: { title: string; items: HeartItem[] }[] = [
  {
    title: 'Casinha',
    items: [
      { id: 'feed', emoji: '🍖', label: 'Alimentar' },
      { id: 'play', emoji: '🧶', label: 'Brincar' },
      { id: 'pet', emoji: '🤲', label: 'Carinho no pet' },
      { id: 'sleep', emoji: '🌙', label: 'Pôr para dormir' },
      { id: 'wake', emoji: '🌅', label: 'Acordar' },
      { id: 'water', emoji: '💧', label: 'Regar na hora' },
      { id: 'sun', emoji: '☀️', label: 'Sol no cacto' },
    ],
  },
  {
    title: 'Recados e humor',
    items: [
      { id: 'note', emoji: '✍️', label: 'Mandar bilhete' },
      { id: 'read', emoji: '💌', label: 'Ler bilhete' },
      { id: 'gift', emoji: '🎁', label: 'Mandar presente' },
      { id: 'open_gift', emoji: '🎀', label: 'Abrir presente' },
      { id: 'mood', emoji: '😊', label: 'Humor do dia' },
    ],
  },
  {
    title: 'Carinhos',
    items: AFFECTION_KINDS.map((id) => ({ id, emoji: AFFECTIONS[id].emoji, label: AFFECTIONS[id].label })),
  },
];

export const HEART_ACTIONS = HEART_GROUPS.flatMap((g) => g.items.map((i) => i.id));
