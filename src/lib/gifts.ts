/** Mesma lista de gift_prices no banco, que guarda os preços. O desenho fica em components/gifts/GiftArt.tsx. */
export type GiftKind =
  | 'rosa' | 'buque' | 'chocolate' | 'cafe' | 'urso' | 'bolo'
  | 'medalha' | 'trevo' | 'cha' | 'guardachuva' | 'lua' | 'pombinha';

export interface Gift {
  id: number;
  sender_id: string;
  kind: GiftKind;
  message: string | null;
  created_at: string;
  opened_at: string | null;
}

/** "says" é o recado que vai junto quando a pessoa não escreve nada. */
export const GIFTS: Record<GiftKind, { label: string; says: string }> = {
  rosa: { label: 'Rosa', says: 'Pensei em você agora.' },
  buque: { label: 'Buquê', says: 'Te amo muito!' },
  chocolate: { label: 'Chocolates', says: 'Para adoçar o seu dia.' },
  cafe: { label: 'Café', says: 'Bom dia, meu amor!' },
  urso: { label: 'Ursinho', says: 'Estou com saudade.' },
  bolo: { label: 'Bolo', says: 'Hoje é dia de comemorar!' },
  medalha: { label: 'Medalha', says: 'Tenho muito orgulho de você.' },
  trevo: { label: 'Trevo', says: 'Boa sorte! Vai dar tudo certo.' },
  cha: { label: 'Chá', says: 'Melhoras! Se cuida, tá?' },
  guardachuva: { label: 'Guarda-chuva', says: 'Dia difícil? Estou aqui com você.' },
  lua: { label: 'Lua', says: 'Boa noite, dorme bem.' },
  pombinha: { label: 'Pombinha', says: 'Desculpa. Vamos fazer as pazes?' },
};

export const GIFT_KINDS = Object.keys(GIFTS) as GiftKind[];

export const giftText = (g: Pick<Gift, 'kind' | 'message'>) => g.message ?? GIFTS[g.kind].says;
