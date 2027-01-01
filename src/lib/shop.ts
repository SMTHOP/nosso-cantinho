/**
 * Lugares da casinha e nomes dos itens. O PREÇO fica no banco (shop_items);
 * o desenho de cada id, em components/house/decor.tsx e components/pet/PetWear.tsx.
 */
export type Slot =
  | 'parede' | 'piso' | 'vista' | 'cortina' | 'sofa'
  | 'tapete' | 'quadro' | 'luminaria' | 'teto' | 'canto'
  | 'frente' | 'vaso' | 'cabeca' | 'pescoco';

/** O que está em uso em cada lugar (sem a chave = original). */
export type Decor = Partial<Record<Slot, string>>;

export interface ShopItem {
  id: string;
  slot: Slot;
  price: number;
}

export interface Purchase {
  item_id: string;
  buyer_id: string | null;
  created_at: string;
}

export const SLOTS: { id: Slot; label: string; emoji: string; original: string }[] = [
  { id: 'parede', label: 'Parede', emoji: '🎨', original: 'Original' },
  { id: 'piso', label: 'Piso', emoji: '🪵', original: 'Original' },
  { id: 'vista', label: 'Vista da janela', emoji: '🏞️', original: 'Só o céu' },
  { id: 'cortina', label: 'Cortinas', emoji: '🪟', original: 'Original' },
  { id: 'sofa', label: 'Sofá', emoji: '🛋️', original: 'Original' },
  { id: 'tapete', label: 'Tapete', emoji: '🧶', original: 'Original' },
  { id: 'quadro', label: 'Parede do sofá', emoji: '🖼️', original: 'Quadrinho' },
  { id: 'luminaria', label: 'Luminária', emoji: '💡', original: 'Original' },
  { id: 'teto', label: 'Teto', emoji: '✨', original: 'Nada' },
  { id: 'canto', label: 'Cantinho', emoji: '🪴', original: 'Nada' },
  { id: 'frente', label: 'Na frente', emoji: '🧸', original: 'Nada' },
  { id: 'vaso', label: 'Vaso do cacto', emoji: '🌵', original: 'Original' },
  { id: 'cabeca', label: 'Cabeça do pet', emoji: '🎩', original: 'Nada' },
  { id: 'pescoco', label: 'Pescoço do pet', emoji: '🧣', original: 'Nada' },
];

export const PET_SLOTS: Slot[] = ['cabeca', 'pescoco'];

export const ITEM_LABEL: Record<string, string> = {
  parede_menta: 'Menta', parede_listras: 'Listrinhas', parede_coracoes: 'Corações', parede_floral: 'Florzinhas', parede_nuvens: 'Nas nuvens', parede_estrelas: 'Céu estrelado',
  piso_claro: 'Madeira clara', piso_escuro: 'Madeira escura', piso_xadrez: 'Xadrez rosa', piso_azulejo: 'Azulejo azul', piso_grama: 'Graminha',
  vista_montanhas: 'Montanhas', vista_praia: 'Praia', vista_cerejeira: 'Cerejeira', vista_cidade: 'Cidade',
  cortina_azul: 'Azul', cortina_verde: 'Verde', cortina_amarela: 'Amarela', cortina_poa: 'Bolinhas',
  sofa_rosa: 'Rosa', sofa_verde: 'Verde musgo', sofa_caramelo: 'Caramelo', sofa_retro: 'Retrô listrado', sofa_nuvem: 'Nuvem',
  tapete_rosa: 'Rosa', tapete_azul: 'Azul', tapete_arcoiris: 'Arco-íris', tapete_margarida: 'Margarida', tapete_coracao: 'Coração',
  quadro_relogio: 'Relógio', quadro_polaroids: 'Varal de fotos', quadro_espelho: 'Espelho de sol', quadro_gatinho: 'Retrato chique', quadro_neon: 'Neon de coração',
  luminaria_papel: 'Lanterna de papel', luminaria_cogumelo: 'Cogumelo', luminaria_lua: 'Lua',
  teto_bandeirinhas: 'Bandeirinhas', teto_plantas: 'Plantas pendentes', teto_luzinhas: 'Luzinhas', teto_estrelas: 'Estrelinhas',
  canto_monstera: 'Costela-de-adão', canto_estante: 'Estante', canto_bau: 'Baú de lembranças', canto_vitrola: 'Vitrola', canto_aquario: 'Aquário', canto_lareira: 'Lareira',
  frente_livros: 'Pilha de livros', frente_bola: 'Bola de praia', frente_cesta: 'Cesta de piquenique', frente_urso: 'Ursinho', frente_violao: 'Violão', frente_telescopio: 'Telescópio',
  vaso_rosa: 'Rosa', vaso_bolinhas: 'Bolinhas', vaso_gatinho: 'Gatinho', vaso_ouro: 'Dourado',
  cabeca_laco: 'Lacinho', cabeca_flor: 'Margarida', cabeca_festa: 'Chapéu de festa', cabeca_boina: 'Boina', cabeca_oculos: 'Óculos escuros', cabeca_coroa: 'Coroa',
  pescoco_guizo: 'Coleira com guizo', pescoco_gravata: 'Gravatinha', pescoco_bandana: 'Bandana', pescoco_cachecol: 'Cachecol',
};
