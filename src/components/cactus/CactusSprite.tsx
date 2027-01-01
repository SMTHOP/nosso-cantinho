import type { CactusStage, CactusThirst } from '../../lib/game';

interface Props {
  stage: CactusStage;
  thirst: CactusThirst;
  hasFlower: boolean;
  inSun: boolean;
  anim?: 'water' | 'water_soggy' | 'sun' | null;
  animKey?: number;
  /** Vaso da loja em uso. */
  pot?: string;
}

// Altura e largura do corpo por estágio
const SIZE: Record<CactusStage, { h: number; w: number }> = {
  broto: { h: 18, w: 16 },
  pequeno: { h: 24, w: 18 },
  medio: { h: 36, w: 22 },
  grande: { h: 50, w: 24 },
};

const GREEN: Record<CactusThirst, { body: string; rib: string }> = {
  hidratado: { body: '#8fc28a', rib: '#6fa56b' },
  pronto: { body: '#97c288', rib: '#78a86a' },
  com_sede: { body: '#b8c37c', rib: '#99a65e' },
  encharcado: { body: '#7fb0a6', rib: '#5f9188' },
};

const INK = '#4a3f45';
const POT_TOP = -24;

/** Cacto em vaso. Origem (0,0) = base do vaso. */
export function CactusSprite({ stage, thirst, hasFlower, inSun, anim, animKey, pot }: Props) {
  const { h, w } = SIZE[stage];
  const { body, rib } = GREEN[thirst];
  const top = POT_TOP - h;
  const soggy = thirst === 'encharcado';

  return (
    <g className="cactus">
      {inSun && <circle className="sun-glow" cx="0" cy={top + h / 2} r={h / 2 + 26} fill="#ffe08a" opacity="0.35" />}

      <g key={animKey} className={anim ? `cactus-anim cactus-anim--${anim}` : 'cactus-anim'}>
        {/* braços (só médio e grande) */}
        {(stage === 'medio' || stage === 'grande') && (
          <path
            d={`M${-w / 2 + 2} ${top + h * 0.6} h-8 a5 5 0 0 1 -5 -5 v-${h * 0.28}`}
            stroke={body}
            strokeWidth="9"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {stage === 'grande' && (
          <path
            d={`M${w / 2 - 2} ${top + h * 0.45} h8 a5 5 0 0 0 5 -5 v-${h * 0.2}`}
            stroke={body}
            strokeWidth="9"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* corpo */}
        <rect x={-w / 2} y={top} width={w} height={h + 4} rx={w / 2} fill={body} />
        <path d={`M0 ${top + 4} V${POT_TOP}`} stroke={rib} strokeWidth="1.5" opacity="0.7" />
        <path d={`M${-w / 4} ${top + 7} V${POT_TOP}`} stroke={rib} strokeWidth="1.2" opacity="0.5" />
        <path d={`M${w / 4} ${top + 7} V${POT_TOP}`} stroke={rib} strokeWidth="1.2" opacity="0.5" />

        {/* carinha */}
        <g transform={`translate(0 ${top + Math.min(14, h * 0.45)})`}>
          {soggy ? (
            <g stroke={INK} strokeWidth="1.4" fill="none" strokeLinecap="round">
              <path d="M-6 -1 l3 -2 M-6 -3 l3 2 M3 -1 l3 -2 M3 -3 l3 2" />
              <path d="M-3 4 q1.5 -1.5 3 0 q1.5 1.5 3 0" />
            </g>
          ) : (
            <g>
              <circle cx="-4" cy="-1" r="1.6" fill={INK} />
              <circle cx="4" cy="-1" r="1.6" fill={INK} />
              <path
                d={thirst === 'com_sede' ? 'M-2.5 4 q2.5 -2 5 0' : 'M-2.5 3 q2.5 2.5 5 0'}
                stroke={INK}
                strokeWidth="1.3"
                fill="none"
                strokeLinecap="round"
              />
              <ellipse cx="-7" cy="2" rx="2" ry="1.2" fill="#f49ca5" opacity="0.6" />
              <ellipse cx="7" cy="2" rx="2" ry="1.2" fill="#f49ca5" opacity="0.6" />
            </g>
          )}
        </g>

        {thirst === 'com_sede' && (
          <path d={`M${w / 2 + 3} ${top + 2} q-2 5 0 7 q2 -2 0 -7`} fill="#9fd3ee" className="sweat" />
        )}

        {hasFlower && <Flower y={top} />}
      </g>

      {/* vaso */}
      <Pot id={pot} soggy={soggy} />

      {soggy && <Drops />}
      {anim === 'water' || anim === 'water_soggy' ? <WateringCan key={`w${animKey}`} top={top} /> : null}
    </g>
  );
}

const POTS: Record<string, [string, string]> = {
  vaso_rosa: ['#eda7ae', '#df8f98'],
  vaso_bolinhas: ['#8fb4d6', '#789fc4'],
  vaso_gatinho: ['#fffaf7', '#e6cfc0'],
  vaso_ouro: ['#ecc05a', '#d5a23b'],
};

function Pot({ id, soggy }: { id?: string; soggy: boolean }) {
  const [side, rim] = (id && POTS[id]) || (soggy ? ['#b9735a', '#a8664f'] : ['#d98c6a', '#c9785a']);
  return (
    <g>
      {id === 'vaso_gatinho' && <path d={`M-21 ${POT_TOP} l2 -12 9 8z M21 ${POT_TOP} l-2 -12 -9 8z`} fill={rim} />}
      <path d={`M-16 0 L-19 ${POT_TOP} H19 L16 0 Z`} fill={side} />
      <rect x="-22" y={POT_TOP - 4} width="44" height="7" rx="2" fill={rim} />
      {id === 'vaso_bolinhas' ? (
        <g fill="#fff">{[[-11, -14], [0, -14], [11, -14], [-6, -6], [6, -6]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.2" />)}</g>
      ) : id === 'vaso_gatinho' ? (
        <g stroke={INK} strokeWidth="1.4" fill="none" strokeLinecap="round">
          <path d="M-8 -12 q2 -3 4 0 M4 -12 q2 -3 4 0 M-2.5 -8 q1.2 2 2.5 0 q1.2 2 2.5 0 M-15 -9 l5 1 M15 -9 l-5 1" />
        </g>
      ) : id === 'vaso_ouro' ? (
        <path d="M-12 -18 L-10 -4 M0 -11 l2 3 -2 3 -2 -3z" stroke="#fff3c9" strokeWidth="2.5" strokeLinecap="round" fill="#fff3c9" />
      ) : (
        <path d="M-8 -12 q8 4 16 0" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" fill="none" />
      )}
    </g>
  );
}

function Flower({ y }: { y: number }) {
  return (
    <g transform={`translate(0 ${y + 1})`} className="flower">
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse key={deg} cx="0" cy="-5" rx="3.6" ry="5.5" fill="#f4a6c0" transform={`rotate(${deg})`} />
      ))}
      <circle r="3" fill="#ffd56b" />
    </g>
  );
}

function Drops() {
  return (
    <g fill="#9fd3ee">
      <ellipse cx="0" cy="2" rx="26" ry="3" opacity="0.6" />
      <path className="drip drip--1" d="M-14 -6 q-2 4 0 5 q2 -1 0 -5" />
      <path className="drip drip--2" d="M14 -10 q-2 4 0 5 q2 -1 0 -5" />
    </g>
  );
}

function WateringCan({ top }: { top: number }) {
  return (
    <g className="watering" transform={`translate(26 ${top - 12})`}>
      <path d="M0 0 h16 v12 h-16 z" fill="#a3c4f3" />
      <path d="M0 3 l-10 -6" stroke="#a3c4f3" strokeWidth="3" strokeLinecap="round" />
      <g className="water-drops" fill="#7fbde6">
        <circle cx="-12" cy="2" r="1.5" />
        <circle cx="-14" cy="7" r="1.5" />
        <circle cx="-11" cy="11" r="1.5" />
      </g>
    </g>
  );
}
