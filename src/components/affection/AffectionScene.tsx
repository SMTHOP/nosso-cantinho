import type { ReactNode } from 'react';
import { BASES, COLORS, SKINS, type Avatar } from '../../lib/avatar';
import type { AffectionKind } from '../../lib/affection';
import { AvatarHairBack, AvatarHead } from '../avatar/AvatarFace';

interface Props {
  /** null = os dois só lado a lado. */
  kind: AffectionKind | null;
  /** Quem faz o carinho (fica à esquerda) e quem recebe. */
  from: Avatar | null;
  to: Avatar | null;
  label: string;
}

// Posição final de cada um (canto do desenho, 100 de largura); o CSS anima a chegada.
const PLACES: Record<AffectionKind | 'idle', { from: string; to: string }> = {
  idle: { from: 'translate(38 24)', to: 'translate(162 24)' },
  abraco: { from: 'translate(65 24) rotate(4 50 150)', to: 'translate(135 24) rotate(-4 50 150)' },
  beijo: { from: 'translate(69 24) rotate(9 50 150)', to: 'translate(131 24) rotate(4 50 150)' },
  cafune: { from: 'translate(52 24)', to: 'translate(146 26) rotate(-4 50 150)' },
  maos: { from: 'translate(55 24)', to: 'translate(145 24)' },
  colo: { from: 'translate(82 96) rotate(82 50 50)', to: 'translate(138 40)' },
  cutucar: { from: 'translate(42 24)', to: 'translate(152 24)' },
};

const CLOSED: Partial<Record<AffectionKind, 'both' | 'from' | 'to'>> = { abraco: 'both', beijo: 'both', cafune: 'to', colo: 'from' };

/** Cena de carinho com os dois avatares de corpo inteiro. */
export function AffectionScene({ kind, from, to, label }: Props) {
  const a = from ?? BASES.ele.start;
  const b = to ?? BASES.ela.start;
  const place = PLACES[kind ?? 'idle'];
  const closed = kind && CLOSED[kind];

  const personA = (
    <g transform={place.from}>
      <g className="aff-a">
        <Person avatar={a} eyesClosed={closed === 'both' || closed === 'from'} arms={kind ? ARMS_A[kind] : 'both'} />
      </g>
    </g>
  );
  const personB = (
    <g transform={place.to}>
      <g className="aff-b">
        <Person avatar={b} eyesClosed={closed === 'both' || closed === 'to'} arms={kind ? ARMS_B[kind] : 'both'} sitting={kind === 'colo'} />
      </g>
    </g>
  );

  return (
    <svg className={`aff-scene aff--${kind ?? 'idle'}`} viewBox="0 0 300 190" role="img" aria-label={label}>
      <ellipse cx="150" cy="177" rx="122" ry="9" className="aff-floor" />
      {kind === 'colo' || kind === 'cutucar' ? <>{personB}{personA}</> : <>{personA}{personB}</>}
      {kind === 'abraco' && (
        <g className="aff-hold">
          <Arm avatar={b} d="M168 119 C150 131 126 132 102 126" />
          <Arm avatar={a} d="M132 119 C150 129 176 129 200 125" />
        </g>
      )}
      {kind === 'beijo' && (
        <>
          <text x="161" y="88" fontSize="13" className="aff-kiss">💋</text>
          <Hearts at={[[150, 44], [132, 34], [170, 32], [150, 22]]} />
        </>
      )}
      {kind === 'cafune' && (
        <>
          <g className="aff-pat">
            <Arm avatar={a} d="M117 118 C136 110 150 80 182 50" />
          </g>
          <Hearts at={[[222, 62], [234, 46], [214, 40]]} />
        </>
      )}
      {kind === 'maos' && (
        <>
          <g className="aff-hold">
            <Arm avatar={b} d="M180 118 Q168 136 151 140" />
            <Arm avatar={a} d="M120 118 Q132 136 149 140" />
          </g>
          <Hearts at={[[150, 116], [141, 100], [159, 94]]} />
        </>
      )}
      {kind === 'colo' && (
        <>
          <g className="aff-pat">
            <Arm avatar={b} d="M172 128 C164 126 158 126 152 130" />
          </g>
          <g className="aff-zzz" aria-hidden="true">
            <text x="112" y="104" fontSize="13">z</text>
            <text x="102" y="92" fontSize="17">z</text>
          </g>
          <Hearts at={[[226, 60], [238, 44]]} />
        </>
      )}
      {kind === 'cutucar' && (
        <>
          <g className="aff-poke">
            <Arm avatar={a} d="M107 118 Q134 122 170 119" finger />
          </g>
          <text x="236" y="52" fontSize="30" className="aff-oi">!</text>
        </>
      )}
      {kind === 'abraco' && <Hearts at={[[150, 40], [130, 30], [172, 28], [152, 18]]} />}
    </svg>
  );
}

type Arms = 'both' | 'left' | 'right' | 'none';
// Braços parados que sobram (o que faz o carinho é desenhado por cima, na cena).
const ARMS_A: Record<AffectionKind, Arms> = { abraco: 'left', beijo: 'both', cafune: 'left', maos: 'left', colo: 'none', cutucar: 'left' };
const ARMS_B: Record<AffectionKind, Arms> = { abraco: 'right', beijo: 'both', cafune: 'both', maos: 'right', colo: 'right', cutucar: 'both' };

function Person({ avatar, eyesClosed, arms, sitting }: { avatar: Avatar; eyesClosed: boolean; arms: Arms; sitting?: boolean }) {
  const { shirt } = COLORS[avatar.color];
  const pants = '#6f7795';
  return (
    <>
      <AvatarHairBack avatar={avatar} />
      {sitting ? (
        <>
          <path d="M34 122 Q12 122 4 131 M66 122 Q86 124 92 131" stroke={pants} strokeWidth="17" strokeLinecap="round" fill="none" />
          <path d="M30 131 H72" stroke={pants} strokeWidth="17" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M42 124 V146 M58 124 V146" stroke={pants} strokeWidth="13" strokeLinecap="round" />
          <path d="M37 152 h7 M56 152 h7" stroke="#5a4a50" strokeWidth="8" strokeLinecap="round" />
        </>
      )}
      <path d="M31 128 C29 104 30 82 50 82 S71 104 69 128 Q50 133 31 128 Z" fill={shirt} />
      {(arms === 'both' || arms === 'left') && <Arm avatar={avatar} d="M34 94 Q24 106 25 119" />}
      {(arms === 'both' || arms === 'right') && <Arm avatar={avatar} d="M66 94 Q76 106 75 119" />}
      <AvatarHead avatar={avatar} eyesClosed={eyesClosed} />
    </>
  );
}

/** Braço com a cor da blusa e a mãozinha na ponta do traço. */
function Arm({ avatar, d, finger }: { avatar: Avatar; d: string; finger?: boolean }) {
  const skin = SKINS[avatar.skin].color;
  const [x, y] = d.trim().split(/[\sA-Z]+/).slice(-2).map(Number);
  return (
    <>
      <path d={d} stroke={COLORS[avatar.color].shirt} strokeWidth="11" strokeLinecap="round" fill="none" />
      <path d={d} stroke="#000" strokeOpacity="0.07" strokeWidth="11" strokeLinecap="round" fill="none" />
      {finger && <path d={`M${x} ${y} h11`} stroke={skin} strokeWidth="4.5" strokeLinecap="round" />}
      <circle cx={x} cy={y} r="6" fill={skin} />
    </>
  );
}

function Hearts({ at }: { at: [number, number][] }): ReactNode {
  return at.map(([x, y], i) => (
    <g key={i} transform={`translate(${x} ${y})`}>
      <path className={`aff-heart aff-heart--${i}`} d="M0 5 C-9 -1 -6 -8 -2.5 -8 C-1 -8 0 -6.5 0 -5.5 C0 -6.5 1 -8 2.5 -8 C6 -8 9 -1 0 5 Z" />
    </g>
  ));
}
