import { useId, type ReactNode } from 'react';
import type { DayPeriod } from '../../lib/dayPeriod';

// Cada peça da sala, no desenho original ou no item escolhido na loja.
// Tudo nas coordenadas da sala (400×300). Cores vão em "style" porque as
// classes da sala (.wall, .sofa-back...) já definem um fill no CSS.

interface Piece {
  /** Id do item em uso; sem ele, o original. */
  id?: string;
  night?: boolean;
}

const HEART = 'M0 6 C-9 -1 -7 -8 -3.2 -8 C-1.2 -8 0 -6 0 -5 C0 -6 1.2 -8 3.2 -8 C7 -8 9 -1 0 6Z';

/** Itens que brilham à noite: a sala os desenha por cima da penumbra. */
export const GLOWS = new Set(['teto_luzinhas', 'teto_estrelas', 'quadro_neon', 'canto_lareira', 'canto_aquario']);

/** Id seguro para usar em url(#...), único por sala na tela. */
export function useSvgId(name: string): string {
  return name + useId().replace(/[^a-zA-Z0-9]/g, '');
}

// ---------------------------------------------------------------- parede
const WALLS: Record<string, { color: string; size?: number; pattern?: ReactNode }> = {
  parede_menta: { color: '#d3e8dc' },
  parede_listras: { color: '#fbeadf', size: 32, pattern: <rect width="16" height="32" fill="#f3cfc8" /> },
  parede_coracoes: {
    color: '#fbe3e6',
    size: 44,
    pattern: (
      <g fill="#eeb0b8">
        <path d={HEART} transform="translate(11 13) scale(0.8)" />
        <path d={HEART} transform="translate(33 35) scale(0.8)" />
      </g>
    ),
  },
  parede_floral: {
    color: '#f6efd9',
    size: 48,
    pattern: (
      <g>
        <Blossom x={12} y={13} petal="#e9a3a0" />
        <Blossom x={36} y={37} petal="#a9bfe0" />
        <path d="M30 12 q4 -5 8 0 q-4 4 -8 0z M8 36 q4 -5 8 0 q-4 4 -8 0z" fill="#b5c99a" />
      </g>
    ),
  },
  parede_nuvens: {
    color: '#cfe5f3',
    size: 84,
    pattern: (
      <g fill="#fff" opacity="0.85">
        <path d="M8 26 a7 7 0 0 1 8 -8 a10 10 0 0 1 18 1 a6 6 0 0 1 4 10 h-28 z" />
        <path d="M50 66 a6 6 0 0 1 7 -7 a8 8 0 0 1 15 1 a5 5 0 0 1 3 9 h-23 z" />
      </g>
    ),
  },
  parede_estrelas: {
    color: '#5b5f92',
    size: 60,
    pattern: (
      <g fill="#fbe7a8">
        <path d="M14 8 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z M45 36 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z" />
        <circle cx="40" cy="12" r="1.5" />
        <circle cx="12" cy="44" r="1.5" />
        <circle cx="28" cy="28" r="1" />
      </g>
    ),
  },
};

function Blossom({ x, y, petal }: { x: number; y: number; petal: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse key={deg} cy="-4" rx="2.6" ry="3.8" fill={petal} transform={`rotate(${deg})`} />
      ))}
      <circle r="2" fill="#ffd56b" />
    </g>
  );
}

export function Wall({ id }: Piece) {
  const patternId = useSvgId('wall');
  const wall = id ? WALLS[id] : undefined;
  return (
    <g>
      <rect width="400" height="214" className="wall" style={wall && { fill: wall.color }} />
      {wall?.pattern && (
        <>
          <pattern id={patternId} width={wall.size} height={wall.size} patternUnits="userSpaceOnUse">
            {wall.pattern}
          </pattern>
          <rect width="400" height="214" fill={`url(#${patternId})`} />
        </>
      )}
      <path d="M0 40 H400" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" />
    </g>
  );
}

// ---------------------------------------------------------------- piso
const FLOORS: Record<string, { color: string; line: string }> = {
  piso_claro: { color: '#f0dcc0', line: '#dfc6a3' },
  piso_escuro: { color: '#a87f68', line: '#8f6952' },
  piso_xadrez: { color: '#fdf3ee', line: '#f2bcbf' },
  piso_azulejo: { color: '#dcebf3', line: '#a9c8da' },
  piso_grama: { color: '#a9cb8e', line: '#86b06d' },
};
const ROWS = [214, 231, 254, 300]; // mais largas perto de quem vê

export function Floor({ id }: Piece) {
  const f = id ? FLOORS[id] : undefined;
  const line = f && { stroke: f.line };
  // Linhas que se abrem a partir de um ponto de fuga no meio da sala.
  const at = (i: number, y: number) => 200 + (i - 8) * 34 * (1 + (y - 214) / 90);
  return (
    <g>
      <rect y="214" width="400" height="86" className="floor" style={f && { fill: f.color }} />
      {(!id || id === 'piso_claro' || id === 'piso_escuro') &&
        [240, 266].map((y) => <path key={y} d={`M0 ${y} H400`} className="floor-line" style={line} />)}
      {id === 'piso_xadrez' &&
        ROWS.slice(0, -1).flatMap((y, r) =>
          Array.from({ length: 16 }, (_, i) => i)
            .filter((i) => (i + r) % 2 === 0)
            .map((i) => {
              const y2 = ROWS[r + 1];
              return <path key={`${r}-${i}`} d={`M${at(i, y)} ${y} H${at(i + 1, y)} L${at(i + 1, y2)} ${y2} H${at(i, y2)}Z`} fill={f!.line} />;
            }),
        )}
      {id === 'piso_azulejo' && (
        <g stroke={f!.line} strokeWidth="1.5">
          {ROWS.slice(1, -1).map((y) => <path key={y} d={`M0 ${y} H400`} />)}
          {Array.from({ length: 17 }, (_, i) => <path key={i} d={`M${at(i, 214)} 214 L${at(i, 300)} 300`} />)}
        </g>
      )}
      {id === 'piso_grama' && (
        <g>
          {Array.from({ length: 26 }, (_, i) => {
            const x = (i * 67) % 396;
            const y = 226 + ((i * 29) % 64);
            return i % 5 === 0 ? (
              <Blossom key={i} x={x} y={y} petal="#fff" />
            ) : (
              <path key={i} d={`M${x} ${y} l2 -7 2 7 2 -5 1 5`} fill="none" stroke={f!.line} strokeWidth="1.6" strokeLinecap="round" />
            );
          })}
        </g>
      )}
      <rect y="208" width="400" height="8" className="baseboard" />
    </g>
  );
}

// ---------------------------------------------------------------- vista (116×104, dentro da janela)
export function View({ id, period }: Piece & { period: DayPeriod }) {
  const night = period === 'night';
  const clip = useSvgId('view');
  if (!id) return null;
  return (
    <g>
      <clipPath id={clip}><rect width="116" height="104" rx="8" /></clipPath>
      <g clipPath={`url(#${clip})`}>
        {id === 'vista_montanhas' && (
          <g>
            <path d="M-4 104 L30 46 L62 104 Z M44 104 L84 40 L124 104 Z" fill={night ? '#56648f' : '#9fb3cf'} />
            <path d="M30 46 l-8 13 6 -3 4 5 5 -3 z M84 40 l-9 14 7 -3 4 5 6 -4 z" fill="#fff" />
            <path d="M0 92 q30 -18 60 -4 t60 -4 V104 H0z" fill={night ? '#3f5f5c' : '#a3c48f'} />
          </g>
        )}
        {id === 'vista_praia' && (
          <g>
            <rect y="62" width="116" height="42" fill={night ? '#3a5a8f' : '#6fc0d6'} />
            <path d="M0 70 q10 -4 20 0 t20 0 20 0 20 0 20 0 20 0 M0 78 q10 -4 20 0 t20 0 20 0 20 0 20 0 20 0" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.5" />
            <path d="M0 90 q40 -10 116 -2 V104 H0z" fill={night ? '#b9a98f' : '#f5dfae'} />
            <path d="M88 62 h16 l-4 6 h-10z" fill="#fffaf7" />
            <path d="M95 61 V44 l10 15z" fill="#e5989b" />
          </g>
        )}
        {id === 'vista_cerejeira' && (
          <g>
            <path d="M0 92 q50 -12 116 0 V104 H0z" fill={night ? '#4b6b5d' : '#b5d39b'} />
            <path d="M92 104 q-2 -28 -6 -46 M88 72 l-16 -16 M87 66 l14 -16" stroke="#8a6455" strokeWidth="6" fill="none" strokeLinecap="round" />
            <g fill={night ? '#c995b0' : '#f7bfd0'}>
              <circle cx="68" cy="46" r="15" /><circle cx="86" cy="34" r="18" /><circle cx="104" cy="46" r="15" /><circle cx="84" cy="52" r="13" />
            </g>
            <g fill={night ? '#dcb0c6' : '#fbdbe4'}>
              <circle cx="78" cy="32" r="6" /><circle cx="98" cy="42" r="5" /><circle cx="66" cy="44" r="4" />
              <ellipse cx="40" cy="62" rx="2.5" ry="1.6" /><ellipse cx="28" cy="80" rx="2.5" ry="1.6" /><ellipse cx="46" cy="88" rx="2.5" ry="1.6" />
            </g>
          </g>
        )}
        {id === 'vista_cidade' && (
          <g>
            <path d="M0 104 V60 h14 V48 h16 v22 h10 V104z M72 104 V58 h12 V42 h18 v20 h14 V104z" fill={night ? '#3d4673' : '#a9b6cf'} />
            <path d="M12 104 V72 h20 v-8 h16 V104z M62 104 V70 h16 v8 h20 v-12 h18 V104z" fill={night ? '#2c3358' : '#8895b5'} />
            {[[4, 66], [18, 54], [24, 62], [18, 80], [36, 72], [41, 82], [76, 64], [88, 50], [94, 58], [68, 78], [84, 84], [104, 74], [109, 84]].map(([x, y]) => (
              <rect key={`${x}-${y}`} x={x} y={y} width="4" height="5" fill={night ? '#ffe08a' : '#dfe7f3'} />
            ))}
          </g>
        )}
      </g>
    </g>
  );
}

// ---------------------------------------------------------------- cortinas (mesma origem da janela)
const CURTAINS: Record<string, string> = {
  cortina_azul: '#b5cfe8',
  cortina_verde: '#bcd3a8',
  cortina_amarela: '#f6dc9a',
  cortina_poa: '#fffaf7',
};

export function Curtains({ id }: Piece) {
  const style = id ? { fill: CURTAINS[id] } : undefined;
  return (
    <g>
      <path d="M-10 -8 h30 q-8 40 -2 112 h-28 z" className="curtain" style={style} />
      <path d="M126 -8 h-30 q8 40 2 112 h28 z" className="curtain" style={style} />
      {id === 'cortina_poa' && (
        <g fill="#e5989b">
          {[4, 22, 40, 58, 76, 94].map((y, i) => (
            <g key={y}>
              <circle cx={i % 2 ? -3 : 3} cy={y} r="2.6" />
              <circle cx={i % 2 ? 7 : 12} cy={y + 8} r="2.6" />
              <circle cx={i % 2 ? 119 : 113} cy={y} r="2.6" />
              <circle cx={i % 2 ? 109 : 104} cy={y + 8} r="2.6" />
            </g>
          ))}
        </g>
      )}
      <rect x="-12" y="-12" width="140" height="6" rx="3" fill="#b5838d" />
    </g>
  );
}

// ---------------------------------------------------------------- sofá
const SOFAS: Record<string, { back: string; seat: string; arm: string; pillow: string }> = {
  sofa_rosa: { back: '#eaa9b0', seat: '#f3c1c5', arm: '#dd949d', pillow: '#fffaf7' },
  sofa_verde: { back: '#94a878', seat: '#aabd8f', arm: '#809566', pillow: '#f6dc9a' },
  sofa_caramelo: { back: '#bd8457', seat: '#cf9a6e', arm: '#a87049', pillow: '#f7ead9' },
  sofa_retro: { back: '#e7a35c', seat: '#f2c17f', arm: '#cf8742', pillow: '#7fb0a6' },
  sofa_nuvem: { back: '#f4f6fb', seat: '#ffffff', arm: '#e9edf6', pillow: '#cfe0f3' },
};

export function Sofa({ id }: Piece) {
  const s = id ? SOFAS[id] : undefined;
  const fill = (c: string | undefined) => (c ? { fill: c } : undefined);
  return (
    <g transform="translate(186 132)">
      {id === 'sofa_nuvem' && (
        <g style={{ fill: s!.back }}>
          <circle cx="30" cy="10" r="20" /><circle cx="62" cy="0" r="24" /><circle cx="98" cy="2" r="22" /><circle cx="126" cy="12" r="19" />
        </g>
      )}
      <rect x="6" y="0" width="140" height="52" rx="18" className="sofa-back" style={fill(s?.back)} />
      {id === 'sofa_retro' && [28, 52, 76, 100, 124].map((x) => <path key={x} d={`M${x} 2 V44`} stroke="#fbe6c4" strokeWidth="6" />)}
      <rect x="0" y="40" width="152" height="40" rx="14" className="sofa-seat" style={fill(s?.seat)} />
      {id === 'sofa_nuvem' && <path d="M24 76 q13 8 26 0 q13 8 26 0 q13 8 26 0 q13 8 26 0" fill="#fff" stroke="#dfe5f0" strokeWidth="1.5" />}
      {id === 'sofa_caramelo' && (
        <g fill="#8f5c3a">
          {[40, 76, 112].map((x) => <circle key={x} cx={x} cy="18" r="2" />)}
          <path d="M75 44 h2 v34 h-2z" opacity="0.5" />
        </g>
      )}
      <rect x="-6" y="30" width="26" height="50" rx="12" className="sofa-arm" style={fill(s?.arm)} />
      <rect x="132" y="30" width="26" height="50" rx="12" className="sofa-arm" style={fill(s?.arm)} />
      <rect x="30" y="22" width="34" height="26" rx="10" fill={s?.pillow ?? '#f6d6d6'} />
      <rect x="14" y="78" width="8" height="8" rx="2" fill="#a07a66" />
      <rect x="130" y="78" width="8" height="8" rx="2" fill="#a07a66" />
    </g>
  );
}

// ---------------------------------------------------------------- tapete
export function Rug({ id }: Piece) {
  switch (id) {
    case 'tapete_arcoiris':
      return (
        <g>
          {['#eaa0a2', '#f6c79a', '#f8e3a1', '#bcd8a8', '#a9cbe6', '#cdb9e2'].map((c, i) => (
            <ellipse key={c} cx="200" cy="262" rx={122 - i * 18} ry={27 - i * 4} fill={c} />
          ))}
        </g>
      );
    case 'tapete_margarida':
      return (
        <g transform="translate(200 262) scale(1 0.24)">
          {Array.from({ length: 12 }, (_, i) => (
            <ellipse key={i} cy="-76" rx="25" ry="46" fill={i % 2 ? '#fffdf8' : '#f7efe6'} transform={`rotate(${i * 30})`} />
          ))}
          <circle r="42" fill="#f7cf6b" />
        </g>
      );
    case 'tapete_coracao':
      return (
        <g transform="translate(200 264)">
          <path d={HEART} transform="scale(17.5 4.1)" fill="#e58f96" />
          <path d={HEART} transform="scale(14.5 3.3)" fill="#f3b6ba" />
        </g>
      );
    default: {
      const color = id === 'tapete_rosa' ? '#efb3b8' : id === 'tapete_azul' ? '#9fbfdd' : undefined;
      return (
        <g>
          <ellipse cx="200" cy="262" rx="120" ry="26" className="rug" style={color ? { fill: color } : undefined} />
          <ellipse cx="200" cy="262" rx="104" ry="20" fill="none" className="rug-border" />
        </g>
      );
    }
  }
}

// ---------------------------------------------------------------- quadro (centro em 260,76)
export function Frame({ id, night }: Piece) {
  switch (id) {
    case 'quadro_relogio':
      return (
        <g transform="translate(260 74)">
          <circle r="24" fill="#fffaf7" stroke="#b98b66" strokeWidth="5" />
          {[0, 90, 180, 270].map((d) => <circle key={d} cy="-17" r="1.8" fill="#4a3f45" transform={`rotate(${d})`} />)}
          <path d="M0 0 V-13 M0 0 L9 5" stroke="#4a3f45" strokeWidth="2.6" strokeLinecap="round" />
          <circle r="2.6" fill="#e5989b" />
        </g>
      );
    case 'quadro_polaroids':
      return (
        <g>
          <path d="M192 56 Q262 74 332 56" fill="none" stroke="#a07a66" strokeWidth="1.8" />
          {[[212, 60, -5, '#bcd8ec'], [248, 65, 3, '#f7c9cc'], [284, 65, -3, '#cfe2b9'], [318, 60, 5, '#f8dfa4']].map(([x, y, r, c], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
              <rect x="-13" width="26" height="31" rx="2" fill="#fff" stroke="#eedcd3" />
              <rect x="-10" y="3" width="20" height="19" fill={c as string} />
              {i % 2 ? (
                <path d={HEART} transform="translate(0 14) scale(0.7)" fill="#e0767d" />
              ) : (
                <g fill="#7d6470"><circle cx="-3.5" cy="12" r="3" /><circle cx="3.5" cy="12" r="3" /><path d="M-8 22 a4.5 6 0 0 1 9 0z M-1 22 a4.5 6 0 0 1 9 0z" /></g>
              )}
              <rect x="-1.5" y="-4" width="3" height="8" rx="1" fill="#d9a066" />
            </g>
          ))}
        </g>
      );
    case 'quadro_espelho':
      return (
        <g transform="translate(260 76)">
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d={`M-3 -19 L0 ${i % 2 ? -29 : -35} L3 -19z`} fill="#dfb04f" transform={`rotate(${i * 22.5})`} />
          ))}
          <circle r="20" fill="#dfb04f" />
          <circle r="16" fill="#dcecf3" />
          <path d="M-9 4 L4 -9 M-4 8 L8 -4" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case 'quadro_gatinho':
      return (
        <g transform="translate(260 78)">
          <rect x="-26" y="-34" width="52" height="62" rx="4" fill="#d5a545" />
          <rect x="-20" y="-28" width="40" height="50" fill="#7c9a92" />
          <path d="M-16 22 q0 -18 16 -18 t16 18z" fill="#5b3f5e" />
          <path d="M-6 8 l6 4 6 -4 v8 l-6 -4 -6 4z" fill="#e5989b" />
          <path d="M-12 -8 l2 -13 8 6 h4 l8 -6 2 13z" fill="#8c8791" />
          <circle cy="-5" r="12" fill="#8c8791" />
          <circle cx="-4.5" cy="-6" r="1.7" fill="#2f2a2d" /><circle cx="4.5" cy="-6" r="1.7" fill="#2f2a2d" />
          <path d="M-3 0 q1.5 2 3 0 q1.5 2 3 0" fill="none" stroke="#2f2a2d" strokeWidth="1.2" />
          <circle cx="4.5" cy="-6" r="4.4" fill="none" stroke="#f3d27a" strokeWidth="1.3" />
        </g>
      );
    case 'quadro_neon':
      return (
        <g transform="translate(260 80)" fill="none" strokeLinejoin="round">
          {night && <Halo rx={62} ry={52} color="#ff7fa5" />}
          <path d={HEART} transform="scale(3.6)" stroke="#ff9dba" strokeWidth="2.6" opacity="0.45" />
          <path d={HEART} transform="scale(3.6)" stroke={night ? '#fff0f4' : '#f4628c'} strokeWidth="1" />
        </g>
      );
    default:
      return (
        <g transform="translate(206 52)">
          <rect width="46" height="38" rx="4" fill="#fffaf7" stroke="#d8b4a0" strokeWidth="4" />
          <path d="M23 30 s-12 -7 -12 -14 a6 6 0 0 1 12 -3 a6 6 0 0 1 12 3 c0 7 -12 14 -12 14z" fill="#e5989b" />
        </g>
      );
  }
}

// ---------------------------------------------------------------- luminária
export function Lamp({ id, night }: Piece) {
  const on = night ? '#ffe9a8' : undefined;
  return (
    <g transform="translate(366 92)">
      {id === 'luminaria_cogumelo' ? (
        <g>
          <path d="M-7 122 Q-4 70 -6 26 H6 Q4 70 7 122z" fill="#fdf1df" />
          <ellipse cy="122" rx="15" ry="4" fill="#e9d6bd" />
          <path d="M-27 28 Q-25 -8 0 -8 T27 28 Q0 36 -27 28z" fill={night ? '#f0837f' : '#dd6b6b'} />
          <g fill={on ?? '#fff6ea'}><circle cx="-11" cy="12" r="5" /><circle cx="5" cy="3" r="4" /><circle cx="14" cy="18" r="4.5" /><circle cx="-1" cy="23" r="3" /></g>
        </g>
      ) : id === 'luminaria_lua' ? (
        <g>
          <rect x="-2" y="26" width="4" height="94" fill="#b9a7c9" />
          <ellipse cy="122" rx="14" ry="4" fill="#b9a7c9" />
          <circle cy="10" r="23" fill={on ?? '#f6ecd0'} />
          <g fill={night ? '#f4d68a' : '#e6d8b3'}><circle cx="-8" cy="4" r="5" /><circle cx="9" cy="14" r="4" /><circle cx="-3" cy="21" r="3" /><circle cx="7" cy="-3" r="2.5" /></g>
        </g>
      ) : (
        <g>
          <rect x="-2" y="20" width="4" height="100" fill="#a07a66" />
          <ellipse cy="122" rx="14" ry="4" fill="#a07a66" />
          {id === 'luminaria_papel' ? (
            <g>
              <ellipse cy="12" rx="23" ry="22" fill={on ?? '#fffaf0'} stroke="#e8d6c0" />
              <path d="M-19 0 Q0 5 19 0 M-23 12 Q0 18 23 12 M-19 24 Q0 29 19 24" fill="none" stroke="#dcc6ab" strokeWidth="1.3" />
              <rect x="-8" y="-12" width="16" height="4" rx="1" fill="#a07a66" />
            </g>
          ) : (
            <path d="M-20 22 L-12 0 H12 L20 22 Z" className={night ? 'lamp-shade lamp-shade--on' : 'lamp-shade'} />
          )}
        </g>
      )}
    </g>
  );
}

/** Luz suave em volta do que brilha à noite. */
function Halo({ cy = 0, rx, ry, color }: { cy?: number; rx: number; ry: number; color: string }) {
  const id = useSvgId('halo');
  return (
    <g className="lamp-glow">
      <radialGradient id={id}>
        <stop offset="0" stopColor={color} stopOpacity="0.6" />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
      <ellipse cy={cy} rx={rx} ry={ry} fill={`url(#${id})`} />
    </g>
  );
}

// ---------------------------------------------------------------- teto
/** Altura do fio que pende em barrigas de "span" de largura a partir de "top". */
function ropeY(x: number, span: number, top: number, sag: number) {
  const t = (x % span) / span;
  return top + 2 * t * (1 - t) * sag;
}
export function Ceiling({ id, night }: Piece) {
  switch (id) {
    case 'teto_bandeirinhas':
      return (
        <g>
          <path d="M0 17 Q100 39 200 17 Q300 39 400 17" fill="none" stroke="#a07a66" strokeWidth="1.5" />
          {Array.from({ length: 15 }, (_, i) => {
            const x = 14 + i * 26.5;
            const y = ropeY(x, 200, 17, 22);
            return <path key={i} d={`M${x - 9} ${y} h18 v17 l-9 -6 -9 6z`} fill={['#e5989b', '#f6cf86', '#a9cbe6', '#b5c99a', '#cdb9e2'][i % 5]} />;
          })}
        </g>
      );
    case 'teto_plantas':
      return (
        <g>
          {[[184, 38], [346, 30]].map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <path d="M-12 0 L0 -30 L12 0" fill="none" stroke="#c9ab8f" strokeWidth="1.5" />
              <g stroke="#7fa873" strokeWidth="2.2" fill="none" strokeLinecap="round"><path d="M-9 2 q-10 12 -6 30 M9 2 q10 10 7 24 M0 6 q-3 18 2 34" /></g>
              <g fill="#93bd84">
                {[[-15, 14], [-17, 25], [-14, 34], [14, 12], [18, 21], [15, 29], [-2, 22], [1, 32], [3, 42]].map(([a, b]) => <ellipse key={`${a}${b}`} cx={a} cy={b} rx="4.5" ry="3" />)}
              </g>
              <path d="M-13 -2 h26 l-4 12 h-18z" fill="#d98c6a" />
            </g>
          ))}
        </g>
      );
    case 'teto_luzinhas':
      return (
        <g>
          <path d="M0 18 Q50 42 100 18 Q150 42 200 18 Q250 42 300 18 Q350 42 400 18" fill="none" stroke="#7d6b6b" strokeWidth="1.4" />
          {Array.from({ length: 16 }, (_, i) => {
            const x = 12 + i * 25;
            const y = ropeY(x, 100, 18, 24) + 4;
            return (
              <g key={i} className={`star star--${i % 3}`}>
                {night && <circle cx={x} cy={y} r="10" fill="#ffe08a" opacity="0.35" />}
                <circle cx={x} cy={y} r="4" fill={night ? '#fff0b3' : '#fbd988'} stroke="#e9bb62" strokeWidth="0.8" />
              </g>
            );
          })}
        </g>
      );
    case 'teto_estrelas':
      return (
        <g>
          {[[176, 34], [204, 22], [272, 30], [302, 42], [330, 24], [388, 36]].map(([x, h], i) => (
            <g key={x}>
              <path d={`M${x} 0 V${h}`} stroke="#c9b6a6" strokeWidth="1" />
              <path
                transform={`translate(${x} ${h + 7})`}
                d="M0 -9 L2.6 -3 9 -2.6 4 1.6 5.6 8 0 4.4 -5.6 8 -4 1.6 -9 -2.6 -2.6 -3Z"
                fill={night ? '#ffeaa0' : '#f4c95d'}
                strokeLinejoin="round"
                className={`star star--${i % 3}`}
              />
            </g>
          ))}
        </g>
      );
    default:
      return null;
  }
}

// ---------------------------------------------------------------- cantinho (embaixo da janela; chão em 62,234)
export function Corner({ id, night }: Piece) {
  const art = (() => {
    switch (id) {
      case 'canto_monstera':
        return (
          <g>
            <path d="M0 -24 Q-4 -50 -24 -58 M0 -24 Q2 -56 4 -70 M0 -24 Q8 -44 28 -52" stroke="#6b9466" strokeWidth="3" fill="none" />
            {[[-26, -58, -50], [4, -70, 0], [30, -52, 55], [-20, -36, -75], [20, -34, 80]].map(([x, y, r], i) => (
              <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
                <path d="M0 12 C-20 8 -18 -12 0 -18 C18 -12 20 8 0 12Z" fill={i % 2 ? '#86b57c' : '#74a66c'} />
                <path d="M0 10 V-14 M-14 -2 l8 2 M14 -2 l-8 2 M-11 6 l6 0 M11 6 l-6 0" stroke="#dcebd2" strokeWidth="1.8" strokeLinecap="round" />
              </g>
            ))}
            <path d="M-17 -26 h34 l-5 26 h-24z" fill="#fffaf7" stroke="#eedcd3" />
            <path d="M-15 -15 h30" stroke="#e5989b" strokeWidth="3" />
          </g>
        );
      case 'canto_estante':
        return (
          <g>
            <rect x="-48" y="-70" width="96" height="70" rx="4" fill="#b98b66" />
            <rect x="-43" y="-65" width="86" height="27" fill="#8f6749" /><rect x="-43" y="-33" width="86" height="27" fill="#8f6749" />
            {['#e5989b', '#a9cbe6', '#f6cf86', '#b5c99a', '#cdb9e2', '#e7a35c'].map((c, i) => (
              <g key={c} fill={c}>
                <rect x={-41 + i * 8} y={-60 + (i % 3) * 2} width="7" height={22 - (i % 3) * 2} rx="1" />
                <rect x={-7 + i * 8} y={-28 + ((i + 1) % 3) * 2} width="7" height={22 - ((i + 1) % 3) * 2} rx="1" />
              </g>
            ))}
            <circle cx="25" cy="-46" r="8" fill="#f8e3a1" /><path d={HEART} transform="translate(25 -45) scale(0.7)" fill="#e0767d" />
            <path d="M-36 -6 l3 -12 h12 l3 12z" fill="#7fb0a6" /><path d="M-27 -18 q-6 -10 -1 -12 q6 2 1 12" fill="#93bd84" />
          </g>
        );
      case 'canto_bau':
        return (
          <g>
            <path d="M-34 -30 Q-34 -54 0 -54 T34 -30z" fill="#a8714b" />
            <rect x="-34" y="-30" width="68" height="30" rx="3" fill="#bd8457" />
            <path d="M-22 -50 V0 M22 -50 V0" stroke="#7d5236" strokeWidth="5" />
            <path d="M-34 -30 h68" stroke="#7d5236" strokeWidth="3" />
            <path d={HEART} transform="translate(0 -25) scale(1.3)" fill="#f3cf72" stroke="#b9913c" strokeWidth="0.8" />
          </g>
        );
      case 'canto_vitrola':
        return (
          <g>
            <path d="M-34 -32 L-38 0 M34 -32 L38 0" stroke="#8f6749" strokeWidth="5" strokeLinecap="round" />
            <rect x="-42" y="-40" width="84" height="12" rx="3" fill="#b98b66" />
            <rect x="-32" y="-56" width="64" height="17" rx="4" fill="#e5989b" /><circle cx="22" cy="-46" r="3" fill="#fffaf7" /><circle cx="12" cy="-46" r="2" fill="#fffaf7" />
            <ellipse cx="-4" cy="-58" rx="24" ry="5.5" fill="#3f383c" /><ellipse cx="-4" cy="-58" rx="8" ry="2" fill="#f6cf86" />
            <path d="M25 -58 V-66 L8 -60" stroke="#8c7b84" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <g className="zzz" fill="#b5838d" fontSize="15" fontWeight="700"><text x="-34" y="-68">♪</text><text x="6" y="-72">♫</text></g>
          </g>
        );
      case 'canto_aquario':
        return (
          <g>
            <rect x="-44" y="-22" width="88" height="22" rx="3" fill="#b98b66" /><path d="M0 -20 V-2" stroke="#8f6749" strokeWidth="2" />
            {night && <Halo cy={-46} rx={75} ry={52} color="#8fe0f0" />}
            <rect x="-40" y="-70" width="80" height="48" rx="5" fill="#a7dced" stroke="#e8f6fa" strokeWidth="3" />
            <path d="M-38 -30 q20 -5 40 0 t36 -1 v7 h-76z" fill="#f2dcae" />
            <path d="M-28 -28 q-6 -10 0 -18 q5 -8 0 -14 M28 -28 q6 -8 0 -14 q-4 -6 1 -12" stroke="#6fa874" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <g className="fish"><ellipse cx="-4" cy="-52" rx="8" ry="5" fill="#f2955a" /><path d="M3 -52 l8 -5 v10z" fill="#f2955a" /><circle cx="-8" cy="-53" r="1.2" fill="#4a3f45" /></g>
            <g className="fish fish--b"><ellipse cx="6" cy="-38" rx="6" ry="4" fill="#e5788b" /><path d="M1 -38 l-7 -4 v8z" fill="#e5788b" /><circle cx="9" cy="-39" r="1" fill="#4a3f45" /></g>
            <g fill="#fff" opacity="0.8"><circle cx="18" cy="-58" r="2" /><circle cx="21" cy="-64" r="1.4" /></g>
          </g>
        );
      case 'canto_lareira':
        return (
          <g>
            {night && <Halo cy={-24} rx={95} ry={70} color="#ffb066" />}
            <rect x="-44" y="-68" width="88" height="68" rx="3" fill="#c98b76" />
            <g stroke="#e3b3a2" strokeWidth="1.4"><path d="M-44 -54 h88 M-44 -40 h16 M28 -40 h16 M-44 -26 h16 M28 -26 h16 M-44 -12 h16 M28 -12 h16 M-20 -68 v14 M6 -68 v14 M30 -68 v14 M-36 -54 v14 M36 -54 v14 M-36 -26 v14 M36 -26 v14" /></g>
            <path d="M-28 0 V-26 Q-28 -46 0 -46 T28 -26 V0z" fill="#4a3538" />
            <path d="M-18 -3 h36 M-14 -8 l28 6 M14 -8 l-28 6" stroke="#8f6749" strokeWidth="5" strokeLinecap="round" />
            <g className="fire"><path d="M-14 -7 Q-18 -22 -7 -30 Q-6 -24 -2 -24 Q-2 -36 6 -40 Q5 -30 11 -25 Q17 -17 13 -7z" fill="#f28b4b" /><path d="M-7 -7 Q-9 -16 -1 -22 Q1 -16 5 -16 Q9 -12 7 -7z" fill="#ffd56b" /></g>
            <rect x="-50" y="-75" width="100" height="9" rx="3" fill="#fffaf7" />
          </g>
        );
      default:
        return null;
    }
  })();
  return art && (
    <g transform="translate(62 236)">
      <ellipse rx="44" ry="5" fill="#000" opacity="0.08" />
      {art}
    </g>
  );
}

// ---------------------------------------------------------------- na frente, à direita (chão em 356,284)
export function Front({ id }: Piece) {
  const art = (() => {
    switch (id) {
      case 'frente_livros':
        return (
          <g>
            <rect x="-26" y="-12" width="52" height="12" rx="2" fill="#7fa3c7" /><rect x="-22" y="-23" width="46" height="11" rx="2" fill="#e5989b" /><rect x="-24" y="-33" width="42" height="10" rx="2" fill="#f2c87c" />
            <path d="M-18 -12 v12 M-14 -23 v11 M-17 -33 v10" stroke="#fff" strokeWidth="2" opacity="0.7" />
            <path d="M-10 -47 h18 v9 a5 5 0 0 1 -5 5 h-8 a5 5 0 0 1 -5 -5z" fill="#fffaf7" stroke="#e3d3c9" /><path d="M8 -44 q7 0 4 6 q-2 2 -4 1" fill="none" stroke="#e3d3c9" strokeWidth="2" />
          </g>
        );
      case 'frente_bola':
        return (
          <g transform="translate(0 -22)">
            <circle r="22" fill="#fffaf7" />
            <path d="M0 -22 Q-20 -12 -19 11 Q-8 2 0 -22z M0 -22 Q20 -14 20 9 Q9 2 0 -22z" fill="#e5989b" />
            <path d="M-19 11 Q-6 8 -4 21.5 A22 22 0 0 1 -19 11z M20 9 Q8 8 6 21 A22 22 0 0 0 20 9z" fill="#8fbfe0" />
            <circle cy="-20" r="4" fill="#f2c87c" />
          </g>
        );
      case 'frente_cesta':
        return (
          <g>
            <path d="M-20 -24 Q0 -58 20 -24" fill="none" stroke="#a8714b" strokeWidth="4" />
            <circle cx="-9" cy="-26" r="7" fill="#dd6b6b" /><ellipse cx="9" cy="-28" rx="6" ry="10" fill="#e3ae6c" transform="rotate(20 9 -28)" />
            <path d="M-29 -25 h58 l-6 25 h-46z" fill="#cf9a6e" />
            <path d="M-27 -16 h54 M-25 -8 h50 M-14 -25 l3 25 M0 -25 v25 M14 -25 l-3 25" stroke="#a8714b" strokeWidth="1.5" />
            <path d="M-30 -27 h34 l-7 15 -7 -5 -8 6z" fill="#fff" /><path d="M-24 -27 v10 M-14 -27 v10 M-4 -27 v9 M-28 -22 h30" stroke="#e5989b" strokeWidth="2.5" opacity="0.7" />
          </g>
        );
      case 'frente_urso':
        return (
          <g>
            <circle cx="-13" cy="-51" r="7" fill="#b98258" /><circle cx="13" cy="-51" r="7" fill="#b98258" /><circle cx="-13" cy="-51" r="3.5" fill="#e6bf9a" /><circle cx="13" cy="-51" r="3.5" fill="#e6bf9a" />
            <ellipse cy="-15" rx="19" ry="16" fill="#b98258" /><ellipse cy="-13" rx="11" ry="10" fill="#e6bf9a" />
            <ellipse cx="-19" cy="-20" rx="6" ry="10" fill="#a87049" transform="rotate(25 -19 -20)" /><ellipse cx="19" cy="-20" rx="6" ry="10" fill="#a87049" transform="rotate(-25 19 -20)" />
            <circle cx="-14" cy="-4" r="8" fill="#a87049" /><circle cx="14" cy="-4" r="8" fill="#a87049" /><circle cx="-14" cy="-4" r="4" fill="#e6bf9a" /><circle cx="14" cy="-4" r="4" fill="#e6bf9a" />
            <circle cy="-39" r="17" fill="#b98258" /><ellipse cy="-34" rx="8" ry="6" fill="#e6bf9a" />
            <circle cx="-6" cy="-41" r="2" fill="#4a3f45" /><circle cx="6" cy="-41" r="2" fill="#4a3f45" /><ellipse cy="-36" rx="2.6" ry="2" fill="#4a3f45" />
            <path d={HEART} transform="translate(0 -13)" fill="#e0767d" />
          </g>
        );
      case 'frente_violao':
        return (
          <g transform="rotate(14) translate(4 0)">
            <rect x="-3.5" y="-86" width="7" height="48" fill="#7d5236" /><rect x="-6" y="-97" width="12" height="13" rx="2" fill="#5f3d28" />
            <path d="M0 0 C-26 0 -26 -28 -13 -30 C-20 -50 20 -50 13 -30 C26 -28 26 0 0 0Z" fill="#dd9a55" stroke="#a8683a" strokeWidth="2" />
            <circle cy="-28" r="6.5" fill="#5f3d28" /><rect x="-8" y="-13" width="16" height="4" rx="1" fill="#5f3d28" />
            <path d="M-1.8 -86 V-12 M1.8 -86 V-12" stroke="#fbe6c4" strokeWidth="0.8" />
          </g>
        );
      case 'frente_telescopio':
        return (
          <g>
            <path d="M0 -44 L-20 0 M0 -44 L20 0 M0 -44 V-2" stroke="#8f6749" strokeWidth="4" strokeLinecap="round" />
            <g transform="translate(0 -50) rotate(-32)">
              <rect x="-28" y="-7" width="40" height="14" rx="3" fill="#5f6fa3" /><rect x="10" y="-9" width="18" height="18" rx="3" fill="#7c8cc0" /><rect x="26" y="-10" width="5" height="20" rx="2" fill="#f2c87c" /><rect x="-35" y="-4" width="9" height="8" rx="2" fill="#f2c87c" />
            </g>
            <circle cy="-45" r="4.5" fill="#f2c87c" />
          </g>
        );
      default:
        return null;
    }
  })();
  return art && (
    <g transform="translate(356 284)">
      <ellipse rx="27" ry="4.5" fill="#000" opacity="0.1" />
      {art}
    </g>
  );
}
