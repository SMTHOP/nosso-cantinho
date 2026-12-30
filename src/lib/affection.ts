/** Espelha affections_kind_check no banco e AFFECTIONS na função avisar-bilhete. */
export type AffectionKind = 'abraco' | 'beijo' | 'cafune' | 'maos' | 'colo' | 'cutucar';

export interface Affection {
  id: number;
  sender_id: string;
  kind: AffectionKind;
  created_at: string;
  seen_at: string | null;
}

export const AFFECTIONS: Record<
  AffectionKind,
  {
    label: string;
    emoji: string;
    /** "Fulano te deu um abraço" */
    received: string;
    /** "Você deu um abraço em Fulano" */
    sent: (name: string) => string;
    /** "Fulano viu o seu abraço" */
    seen: string;
    giveBack: string;
  }
> = {
  abraco: { label: 'Abraço', emoji: '🤗', received: 'te deu um abraço', sent: (n) => `deu um abraço em ${n}`, seen: 'viu o seu abraço', giveBack: 'Abraçar de volta' },
  beijo: { label: 'Beijo', emoji: '💋', received: 'te deu um beijo', sent: (n) => `deu um beijo em ${n}`, seen: 'viu o seu beijo', giveBack: 'Beijar de volta' },
  cafune: { label: 'Cafuné', emoji: '🥰', received: 'te fez um cafuné', sent: (n) => `fez um cafuné em ${n}`, seen: 'viu o seu cafuné', giveBack: 'Fazer cafuné também' },
  maos: { label: 'Mãos dadas', emoji: '🤝', received: 'segurou a sua mão', sent: (n) => `segurou a mão de ${n}`, seen: 'viu que você segurou a mão', giveBack: 'Segurar também' },
  colo: { label: 'Colinho', emoji: '😌', received: 'deitou no seu colo', sent: (n) => `deitou no colo de ${n}`, seen: 'viu que você deitou no colo', giveBack: 'Deitar também' },
  cutucar: { label: 'Cutucar', emoji: '👉', received: 'te cutucou', sent: (n) => `cutucou ${n}`, seen: 'viu a sua cutucada', giveBack: 'Cutucar de volta' },
};

export const AFFECTION_KINDS = Object.keys(AFFECTIONS) as AffectionKind[];
