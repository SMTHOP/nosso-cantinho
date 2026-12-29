// Opções do avatar. As mesmas listas são conferidas em public.set_avatar (banco).

export const SKINS = {
  clara: { label: 'Clara', color: '#fbdcc8' },
  bege: { label: 'Bege', color: '#f3c7a6' },
  dourada: { label: 'Dourada', color: '#e2ad82' },
  morena: { label: 'Morena', color: '#c98d62' },
  marrom: { label: 'Marrom', color: '#9c6843' },
  escura: { label: 'Escura', color: '#6e4630' },
} as const;

export const HAIRS = {
  careca: { label: 'Careca' },
  raspado: { label: 'Bem baixo' },
  curto: { label: 'Curto' },
  joaozinho: { label: 'Joãozinho' },
  chanel: { label: 'Chanel' },
  medio: { label: 'Médio' },
  longo: { label: 'Longo' },
  cacheado: { label: 'Cacheado' },
  coque: { label: 'Coque' },
} as const;

export const HAIR_COLORS = {
  preto: { label: 'Preto', color: '#3a2f33' },
  castanho: { label: 'Castanho', color: '#6d4630' },
  mel: { label: 'Mel', color: '#a8713f' },
  loiro: { label: 'Loiro', color: '#e6bf6a' },
  ruivo: { label: 'Ruivo', color: '#d0602c' },
  grisalho: { label: 'Grisalho', color: '#a9a4a8' },
  rosa: { label: 'Rosa', color: '#e58fb0' },
} as const;

export const GLASSES = { sem: { label: 'Sem' }, redondo: { label: 'Redondo' }, quadrado: { label: 'Quadrado' } } as const;
export const BEARDS = { sem: { label: 'Sem' }, rala: { label: 'Rala' }, cheia: { label: 'Cheia' }, bigode: { label: 'Bigode' } } as const;

export const COLORS = {
  rosa: { label: 'Rosa', color: '#f6cfd1', shirt: '#e5989b' },
  azul: { label: 'Azul', color: '#cfdff1', shirt: '#8eabd1' },
  verde: { label: 'Verde', color: '#dbe8cb', shirt: '#9fb87f' },
  amarelo: { label: 'Amarelo', color: '#fbe9bd', shirt: '#e3b75e' },
  lilas: { label: 'Lilás', color: '#e2d6ee', shirt: '#ac93c6' },
} as const;

export interface Avatar {
  skin: keyof typeof SKINS;
  hair: keyof typeof HAIRS;
  hairColor: keyof typeof HAIR_COLORS;
  glasses: keyof typeof GLASSES;
  beard: keyof typeof BEARDS;
  color: keyof typeof COLORS;
}

export type Base = 'ela' | 'ele';

/** Ela / Ele: ponto de partida e quais cortes aparecem primeiro. Barba só em "ele". */
export const BASES: Record<Base, { label: string; hairs: Avatar['hair'][]; start: Avatar }> = {
  ela: {
    label: 'Ela',
    hairs: ['chanel', 'joaozinho', 'medio', 'longo', 'cacheado', 'coque', 'curto', 'raspado', 'careca'],
    start: { skin: 'clara', hair: 'chanel', hairColor: 'ruivo', glasses: 'redondo', beard: 'sem', color: 'verde' },
  },
  ele: {
    label: 'Ele',
    hairs: ['raspado', 'curto', 'joaozinho', 'cacheado', 'careca', 'medio', 'longo', 'coque', 'chanel'],
    start: { skin: 'bege', hair: 'raspado', hairColor: 'preto', glasses: 'quadrado', beard: 'sem', color: 'azul' },
  },
};

/** Ao reabrir um avatar salvo, deduz qual conjunto de opções mostrar. */
export function guessBase(a: Avatar): Base {
  return a.beard !== 'sem' || ['raspado', 'curto', 'careca'].includes(a.hair) ? 'ele' : 'ela';
}

/** Confere o que veio do banco (null = ainda não escolheu → mostra a inicial). */
export function parseAvatar(value: unknown): Avatar | null {
  const a = value as Avatar | null | undefined;
  return a && a.skin in SKINS && a.hair in HAIRS && a.hairColor in HAIR_COLORS && a.glasses in GLASSES && a.beard in BEARDS && a.color in COLORS
    ? a
    : null;
}
