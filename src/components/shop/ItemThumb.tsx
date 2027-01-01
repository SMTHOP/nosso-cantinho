import type { Species } from '../../lib/game';
import type { Slot } from '../../lib/shop';
import { CactusSprite } from '../cactus/CactusSprite';
import { Ceiling, Corner, Curtains, Floor, Frame, Front, Lamp, Rug, Sofa, View, Wall } from '../house/decor';
import { PetSprite } from '../pet/PetSprite';

// Recorte da sala onde cada peça aparece (proporção 4:3).
const BOX: Record<Slot, string> = {
  parede: '200 50 112 84',
  piso: '130 210 120 90',
  vista: '-8 2 132 99',
  cortina: '-20 -18 156 117',
  sofa: '172 92 180 135',
  tapete: '70 168 260 195',
  quadro: '186 22 148 111',
  luminaria: '286 76 160 120',
  teto: '160 0 148 111',
  canto: '-2 144 132 99',
  frente: '286 184 140 105',
  vaso: '-38 -46 72 54',
  cabeca: '-62 -118 124 93',
  pescoco: '-56 -84 112 84',
};

/** Miniatura do item: o mesmo desenho da sala, recortado. */
export function ItemThumb({ slot, id, species }: { slot: Slot; id?: string; species: Species | null }) {
  return (
    <svg className="room shop-thumb" viewBox={BOX[slot]} aria-hidden="true">
      {draw(slot, id, species ?? 'gatinho')}
    </svg>
  );
}

function draw(slot: Slot, id: string | undefined, species: Species) {
  switch (slot) {
    case 'parede': return <Wall id={id} />;
    case 'piso': return <Floor id={id} />;
    case 'vista': return <><rect width="116" height="104" rx="8" fill="#c5e5f4" /><View id={id} period="day" /></>;
    case 'cortina': return <><rect width="116" height="104" fill="#c5e5f4" /><Curtains id={id} /></>;
    case 'sofa': return <Sofa id={id} />;
    case 'tapete': return <Rug id={id} />;
    case 'quadro': return <Frame id={id} />;
    case 'luminaria': return <Lamp id={id} />;
    case 'teto': return <Ceiling id={id} />;
    case 'canto': return <Corner id={id} />;
    case 'frente': return <Front id={id} />;
    case 'vaso': return <CactusSprite stage="pequeno" thirst="hidratado" hasFlower={false} inSun={false} pot={id} />;
    case 'cabeca': return <PetSprite species={species} mood="tranquilo" head={id} />;
    case 'pescoco': return <PetSprite species={species} mood="tranquilo" neck={id} />;
  }
}
