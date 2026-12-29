import type { ReactNode } from 'react';
import type { DayPeriod } from '../../lib/dayPeriod';

interface Props {
  period: DayPeriod;
  /** Desenhado no tapete (o pet). Origem = chão no centro do tapete. */
  pet?: ReactNode;
  /** Desenhado no parapeito da janela (o cacto). */
  plant?: ReactNode;
  /** O pet está acordado e pode entregar as cartinhas? Dormindo, elas ficam ao lado dele. */
  petAwake?: boolean;
  /** Bilhetinhos ainda não lidos por quem está vendo. */
  unreadLetters?: number;
  /** Bilhete mais novo: quando muda, o pet faz uma nova entrega. */
  newestLetter?: number;
  onLetterClick?: () => void;
}

const SKY: Record<DayPeriod, [string, string]> = {
  day: ['#a8d8f0', '#e3f4fb'],
  dusk: ['#f6a9a0', '#fdd9b5'],
  night: ['#2b3a67', '#51608f'],
};

/** A sala da casinha, toda em SVG. viewBox 400×300. */
export function Room({ period, pet, plant, petAwake, unreadLetters = 0, newestLetter, onLetterClick }: Props) {
  const night = period === 'night';
  const delivering = unreadLetters > 0 && !!pet && !!petAwake;
  const [skyTop, skyBottom] = SKY[period];

  return (
    <svg
      className={`room room--${period}`}
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={night ? 'A casinha à noite, com o abajur aceso' : 'A casinha durante o dia'}
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={skyTop} />
          <stop offset="1" stopColor={skyBottom} />
        </linearGradient>
        <radialGradient id="lamp-glow">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* parede e piso */}
      <rect width="400" height="214" className="wall" />
      <path d="M0 40 H400" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" />
      <rect y="214" width="400" height="86" className="floor" />
      {[240, 266].map((y) => (
        <path key={y} d={`M0 ${y} H400`} className="floor-line" />
      ))}
      <rect y="208" width="400" height="8" className="baseboard" />

      {/* janela */}
      <g transform="translate(36 34)">
        <rect width="116" height="104" rx="8" fill="url(#sky)" />
        {period === 'day' && (
          <g>
            <circle cx="88" cy="26" r="12" fill="#ffe08a" className="sun" />
            <g fill="#fff" opacity="0.9" className="cloud">
              <ellipse cx="34" cy="44" rx="16" ry="7" />
              <ellipse cx="44" cy="39" rx="10" ry="8" />
            </g>
          </g>
        )}
        {period === 'dusk' && <circle cx="58" cy="96" r="20" fill="#ffc98a" opacity="0.9" />}
        {night && (
          <g>
            <path d="M88 16 a14 14 0 1 0 12 22 a11 11 0 1 1 -12 -22 z" fill="#fdf3c4" />
            {[
              [20, 20],
              [44, 34],
              [30, 62],
              [70, 52],
              [98, 72],
              [16, 86],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="1.6" fill="#fff" className={`star star--${i % 3}`} />
            ))}
          </g>
        )}
        <path d="M58 0 V104 M0 52 H116" stroke="#fffaf7" strokeWidth="5" />
        <rect width="116" height="104" rx="8" fill="none" stroke="#fffaf7" strokeWidth="7" />
        {/* cortinas */}
        <path d="M-10 -8 h30 q-8 40 -2 112 h-28 z" className="curtain" />
        <path d="M126 -8 h-30 q8 40 2 112 h28 z" className="curtain" />
        <rect x="-12" y="-12" width="140" height="6" rx="3" fill="#b5838d" />
        {/* parapeito */}
        <rect x="-8" y="104" width="132" height="8" rx="3" fill="#fffaf7" />
      </g>

      {/* cacto no parapeito */}
      <g transform="translate(94 138) scale(1.2)">{plant}</g>

      {/* quadrinho */}
      <g transform="translate(206 52)">
        <rect width="46" height="38" rx="4" fill="#fffaf7" stroke="#d8b4a0" strokeWidth="4" />
        <path d="M23 30 s-12 -7 -12 -14 a6 6 0 0 1 12 -3 a6 6 0 0 1 12 3 c0 7 -12 14 -12 14z" fill="#e5989b" />
      </g>

      {/* sofá */}
      <g transform="translate(186 132)">
        <rect x="6" y="0" width="140" height="52" rx="18" className="sofa-back" />
        <rect x="0" y="40" width="152" height="40" rx="14" className="sofa-seat" />
        <rect x="-6" y="30" width="26" height="50" rx="12" className="sofa-arm" />
        <rect x="132" y="30" width="26" height="50" rx="12" className="sofa-arm" />
        <rect x="30" y="22" width="34" height="26" rx="10" fill="#f6d6d6" />
        <rect x="14" y="78" width="8" height="8" rx="2" fill="#a07a66" />
        <rect x="130" y="78" width="8" height="8" rx="2" fill="#a07a66" />
      </g>

      {/* abajur */}
      <g transform="translate(366 92)">
        {night && <circle cx="0" cy="18" r="70" fill="url(#lamp-glow)" className="lamp-glow" />}
        <rect x="-2" y="20" width="4" height="100" fill="#a07a66" />
        <ellipse cx="0" cy="122" rx="14" ry="4" fill="#a07a66" />
        <path d="M-20 22 L-12 0 H12 L20 22 Z" className={night ? 'lamp-shade lamp-shade--on' : 'lamp-shade'} />
      </g>

      {/* tapete */}
      <ellipse cx="200" cy="262" rx="120" ry="26" className="rug" />
      <ellipse cx="200" cy="262" rx="104" ry="20" fill="none" className="rug-border" />

      {/* penumbra da noite: escurece a sala, mas não a luz do abajur */}
      {night && <rect width="400" height="300" className="night-shade" />}
      {night && <circle cx="366" cy="110" r="60" fill="url(#lamp-glow)" opacity="0.6" />}

      <g transform="translate(200 268)">
        {delivering ? <Courier key={newestLetter} pet={pet} count={unreadLetters} onClick={onLetterClick} /> : pet}
        {unreadLetters > 0 && !delivering && (
          <g transform="translate(-58 -10)">
            <LetterButton className="letters" count={unreadLetters} onClick={onLetterClick}>
              <Envelopes count={unreadLetters} />
            </LetterButton>
          </g>
        )}
      </g>
    </svg>
  );
}

/**
 * O pet some pela esquerda, volta correndo com a cartinha na boca e espera.
 * Tocar nele (ou na carta) abre o bilhete.
 */
function Courier({ pet, count, onClick }: { pet: ReactNode; count: number; onClick?: () => void }) {
  return (
    <LetterButton className="courier" count={count} onClick={onClick}>
      <g className="courier-run">
        <g className="courier-flip">
          <g className="courier-step">
            {pet}
            <g className="courier-letter">
              <Envelopes count={count} />
            </g>
          </g>
        </g>
      </g>
      <g className="courier-say">
        <path d="M-92 -112 h52 a9 9 0 0 1 9 9 v10 a9 9 0 0 1 -9 9 h-3 l5 9 l-14 -9 h-40 a9 9 0 0 1 -9 -9 v-10 a9 9 0 0 1 9 -9 z" fill="#fff" stroke="#eedcd3" />
        <text x="-66" y="-97.5" textAnchor="middle" dominantBaseline="central" fontSize="12" fontWeight="700" fill="#4a3f45">
          Pra você!
        </text>
      </g>
    </LetterButton>
  );
}

/** Área que abre o bilhete mais antigo: clicável e acessível por teclado. */
function LetterButton({ className, count, onClick, children }: { className: string; count: number; onClick?: () => void; children: ReactNode }) {
  return (
    <g
      className={className}
      role="button"
      tabIndex={0}
      aria-label={count === 1 ? 'Abrir bilhetinho novo' : `Abrir bilhetinhos (${count} novos)`}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      {children}
    </g>
  );
}

/** Uma a três cartinhas empilhadas, com o total quando há mais de uma. */
function Envelopes({ count }: { count: number }) {
  const shown = Math.min(count, 3);
  return (
    <g>
      <rect x="-26" y="-22" width="62" height="50" fill="transparent" />
      {Array.from({ length: shown }, (_, i) => (
        <g key={i} transform={`translate(${(i - shown + 1) * 4} ${(i - shown + 1) * 3}) rotate(${(i - shown + 1) * -7})`}>
          <rect x="-18" y="-12" width="36" height="24" rx="3" fill="#fffaf7" stroke="#e5989b" strokeWidth="1.5" />
          <path d="M-18 -11 L0 3 L18 -11" fill="none" stroke="#e5989b" strokeWidth="1.5" />
          {i === shown - 1 && (
            <path d="M0 6 C-5 2 -4.5 -1.5 -2 -1.5 C-0.8 -1.5 0 -0.5 0 0 C0 -0.5 0.8 -1.5 2 -1.5 C4.5 -1.5 5 2 0 6Z" fill="#e5989b" />
          )}
        </g>
      ))}
      {count > 1 && (
        <g transform="translate(19 -12)">
          <circle r="9" fill="#b5545c" stroke="#fff" strokeWidth="1.5" />
          <text textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="700" fill="#fff">
            {count}
          </text>
        </g>
      )}
    </g>
  );
}
