import type { PetAction, PetMood, Species } from '../../lib/game';
import { PetHead, PetNeck } from './PetWear';

interface Props {
  species: Species;
  mood: PetMood;
  /** Ação recém-feita (anima por ~1,5s). A key muda a cada ação. */
  anim?: PetAction | null;
  animKey?: number;
  /** Roupinhas da loja em uso. */
  head?: string;
  neck?: string;
}

interface Palette {
  body: string;
  belly: string;
  ear: string;
  inner: string;
}

const PALETTES: Record<Species, Palette> = {
  gatinho: { body: '#f2b880', belly: '#fbe3c8', ear: '#e9a465', inner: '#f6b5b8' },
  cachorrinho: { body: '#e6c9a8', belly: '#f7ead9', ear: '#b98b66', inner: '#d9a98a' },
  coelho: { body: '#f4eeea', belly: '#ffffff', ear: '#ece2dc', inner: '#f6c1c6' },
  hamster: { body: '#f0c27f', belly: '#fff4e0', ear: '#e3a95e', inner: '#f6b5b8' },
};

/**
 * Pet desenhado em SVG. Origem (0,0) = chão, centro do pet.
 * O <g> externo é posicionado por quem usa; as animações CSS ficam nos <g> internos.
 */
export function PetSprite({ species, mood, anim, animKey, head, neck }: Props) {
  const c = PALETTES[species];
  const sleeping = mood === 'dormindo';

  return (
    <g className={`pet ${sleeping ? 'pet--sleeping' : ''}`}>
      {/* sombra */}
      <ellipse cx="0" cy="0" rx="34" ry="6" fill="#000" opacity="0.08" />

      <g key={animKey} className={anim ? `pet-anim pet-anim--${anim}` : 'pet-anim'}>
        <g className="pet-breath">
          <Tail species={species} c={c} />
          {/* corpo */}
          <ellipse cx="0" cy="-22" rx="30" ry="22" fill={c.body} />
          <ellipse cx="0" cy="-18" rx="18" ry="14" fill={c.belly} />
          {/* patinhas */}
          <ellipse cx="-14" cy="-3" rx="8" ry="5" fill={c.body} />
          <ellipse cx="14" cy="-3" rx="8" ry="5" fill={c.body} />
          <Ears species={species} c={c} />
          {/* cabeça */}
          <circle cx="0" cy="-54" r="24" fill={c.body} />
          {species === 'hamster' && <ellipse cx="0" cy="-46" rx="16" ry="11" fill={c.belly} />}
          <Face mood={mood} species={species} skin={c.body} />
          <PetNeck id={neck} />
          <PetHead id={head} />
        </g>
      </g>

      <MoodBubble mood={mood} />
      {anim === 'pet' && <Hearts key={`h${animKey}`} />}
      {anim === 'feed' && <FoodBowl key={`f${animKey}`} />}
    </g>
  );
}

function Ears({ species, c }: { species: Species; c: Palette }) {
  switch (species) {
    case 'gatinho':
      return (
        <g>
          <path d="M-22 -64 L-18 -86 L-4 -74 Z" fill={c.ear} />
          <path d="M22 -64 L18 -86 L4 -74 Z" fill={c.ear} />
          <path d="M-17 -68 L-15 -80 L-8 -73 Z" fill={c.inner} />
          <path d="M17 -68 L15 -80 L8 -73 Z" fill={c.inner} />
        </g>
      );
    case 'cachorrinho':
      return (
        <g>
          <ellipse cx="-24" cy="-52" rx="8" ry="16" fill={c.ear} transform="rotate(18 -24 -52)" />
          <ellipse cx="24" cy="-52" rx="8" ry="16" fill={c.ear} transform="rotate(-18 24 -52)" />
        </g>
      );
    case 'coelho':
      return (
        <g>
          <ellipse cx="-10" cy="-90" rx="7" ry="22" fill={c.ear} transform="rotate(-8 -10 -90)" />
          <ellipse cx="10" cy="-90" rx="7" ry="22" fill={c.ear} transform="rotate(8 10 -90)" />
          <ellipse cx="-10" cy="-90" rx="3.5" ry="16" fill={c.inner} transform="rotate(-8 -10 -90)" />
          <ellipse cx="10" cy="-90" rx="3.5" ry="16" fill={c.inner} transform="rotate(8 10 -90)" />
        </g>
      );
    case 'hamster':
      return (
        <g>
          <circle cx="-17" cy="-73" r="7" fill={c.ear} />
          <circle cx="17" cy="-73" r="7" fill={c.ear} />
          <circle cx="-17" cy="-73" r="3.5" fill={c.inner} />
          <circle cx="17" cy="-73" r="3.5" fill={c.inner} />
        </g>
      );
  }
}

function Tail({ species, c }: { species: Species; c: Palette }) {
  switch (species) {
    case 'gatinho':
      return <path d="M26 -16 C48 -14 46 -44 36 -46" stroke={c.ear} strokeWidth="7" fill="none" strokeLinecap="round" />;
    case 'cachorrinho':
      return <ellipse cx="30" cy="-26" rx="5" ry="10" fill={c.ear} transform="rotate(35 30 -26)" className="dog-tail" />;
    case 'coelho':
      return <circle cx="29" cy="-14" r="8" fill="#fff" />;
    case 'hamster':
      return null;
  }
}

const INK = '#4a3f45';

function Face({ mood, species, skin }: { mood: PetMood; species: Species; skin: string }) {
  const eyes = (() => {
    switch (mood) {
      case 'feliz':
        return (
          <g stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round">
            <path d="M-13 -55 q4 -6 8 0" />
            <path d="M5 -55 q4 -6 8 0" />
          </g>
        );
      case 'dormindo':
        return (
          <g stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round">
            <path d="M-13 -56 q4 4 8 0" />
            <path d="M5 -56 q4 4 8 0" />
          </g>
        );
      case 'sonolento':
        return (
          <g>
            <circle cx="-9" cy="-55" r="3.2" fill={INK} />
            <circle cx="9" cy="-55" r="3.2" fill={INK} />
            {/* pálpebras pesadas */}
            <rect x="-14" y="-61" width="10" height="5" fill={skin} />
            <rect x="4" y="-61" width="10" height="5" fill={skin} />
            <path d="M-14 -56 h10 M4 -56 h10" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'tristinho':
        return (
          <g>
            <circle cx="-9" cy="-54" r="3.2" fill={INK} />
            <circle cx="9" cy="-54" r="3.2" fill={INK} />
            <path d="M-14 -60 l8 -3 M14 -60 l-8 -3" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            <path d="M-11 -49 q-2 5 0 7 q2 -2 0 -7" fill="#9fd3ee" className="tear" />
          </g>
        );
      default:
        return (
          <g>
            <circle cx="-9" cy="-55" r={mood === 'com_fome' ? 4 : 3.2} fill={INK} />
            <circle cx="9" cy="-55" r={mood === 'com_fome' ? 4 : 3.2} fill={INK} />
            <circle cx="-8" cy="-56.5" r="1.1" fill="#fff" />
            <circle cx="10" cy="-56.5" r="1.1" fill="#fff" />
          </g>
        );
    }
  })();

  const mouth = (() => {
    switch (mood) {
      case 'feliz':
        return <path d="M-6 -45 q6 7 12 0" stroke={INK} strokeWidth="2" fill="#e88" strokeLinejoin="round" />;
      case 'com_fome':
        return <ellipse cx="0" cy="-43" rx="3" ry="3.5" fill={INK} />;
      case 'tristinho':
        return <path d="M-5 -41 q5 -5 10 0" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />;
      case 'dormindo':
        return <ellipse cx="0" cy="-44" rx="2" ry="1.5" fill={INK} />;
      default:
        return <path d="M-5 -45 q2.5 3 5 0 q2.5 3 5 0" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />;
    }
  })();

  return (
    <g>
      {eyes}
      {/* focinho/nariz */}
      <ellipse cx="0" cy="-49" rx={species === 'cachorrinho' ? 3.5 : 2.2} ry="1.8" fill={species === 'cachorrinho' ? INK : '#e58f9a'} />
      {mouth}
      {/* bochechas */}
      <ellipse cx="-16" cy="-47" rx="4.5" ry="2.8" fill="#f49ca5" opacity="0.55" />
      <ellipse cx="16" cy="-47" rx="4.5" ry="2.8" fill="#f49ca5" opacity="0.55" />
      {species === 'gatinho' && (
        <g stroke={INK} strokeWidth="1" opacity="0.5" strokeLinecap="round">
          <path d="M-12 -48 h-12 M-12 -45 l-11 3 M12 -48 h12 M12 -45 l11 3" />
        </g>
      )}
    </g>
  );
}

function MoodBubble({ mood }: { mood: PetMood }) {
  if (mood === 'dormindo') {
    return (
      <g className="zzz" fill="#7d6b9e" stroke="#fff" strokeWidth="0.8" paintOrder="stroke" fontWeight="800">
        <text x="22" y="-80" fontSize="12">z</text>
        <text x="31" y="-92" fontSize="15">z</text>
        <text x="42" y="-106" fontSize="18">Z</text>
      </g>
    );
  }
  const icon = mood === 'com_fome' ? '🍖' : mood === 'sonolento' ? '🥱' : null;
  if (!icon) return null;
  return (
    <g className="bubble" transform="translate(40 -96)">
      <circle r="15" fill="#fff" stroke="#eedcd3" />
      <circle cx="-12" cy="14" r="3" fill="#fff" stroke="#eedcd3" />
      <text textAnchor="middle" dominantBaseline="central" fontSize="16">{icon}</text>
    </g>
  );
}

function Hearts() {
  return (
    <g className="float-hearts" fill="#e5989b">
      {[-22, 0, 22].map((x, i) => (
        <path
          key={x}
          className={`float-heart float-heart--${i}`}
          transform={`translate(${x} -88)`}
          d="M0 6 C-8 0 -7 -6 -3 -6 C-1 -6 0 -4 0 -3 C0 -4 1 -6 3 -6 C7 -6 8 0 0 6 Z"
        />
      ))}
    </g>
  );
}

function FoodBowl() {
  return (
    <g className="food-bowl" transform="translate(-48 0)">
      <path d="M-14 -10 h28 l-4 10 h-20 z" fill="#a3c4f3" />
      <ellipse cx="0" cy="-10" rx="14" ry="3.5" fill="#c9a27e" />
    </g>
  );
}
