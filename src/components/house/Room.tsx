import type { ReactNode } from 'react';
import type { DayPeriod } from '../../lib/dayPeriod';
import type { Decor } from '../../lib/shop';
import { GiftBox } from '../gifts/GiftArt';
import { Ceiling, Corner, Curtains, Floor, Frame, Front, GLOWS, Lamp, Rug, Sofa, useSvgId, View, Wall } from './decor';

interface Props {
  period: DayPeriod;
  /** Itens da loja em uso. */
  decor?: Decor;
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
  /** Presentes que ainda não abri. */
  wrappedGifts?: number;
  onGiftClick?: () => void;
}

const SKY: Record<DayPeriod, [string, string]> = {
  day: ['#a8d8f0', '#e3f4fb'],
  dusk: ['#f6a9a0', '#fdd9b5'],
  night: ['#2b3a67', '#51608f'],
};

/** A sala da casinha, toda em SVG. viewBox 400×300. */
export function Room({ period, decor = {}, pet, plant, petAwake, unreadLetters = 0, newestLetter, onLetterClick, wrappedGifts = 0, onGiftClick }: Props) {
  const night = period === 'night';
  const delivering = unreadLetters > 0 && !!pet && !!petAwake;
  const [skyTop, skyBottom] = SKY[period];
  // A loja mostra uma segunda sala: cada uma precisa dos próprios ids.
  const sky = useSvgId('sky');
  const glow = useSvgId('glow');
  const glowing = {
    teto: <Ceiling id={decor.teto} night={night} />,
    quadro: <Frame id={decor.quadro} night={night} />,
    canto: <Corner id={decor.canto} night={night} />,
  };
  const lit = (slot: keyof typeof glowing) => night && GLOWS.has(decor[slot] ?? '');

  return (
    <svg
      className={`room room--${period}`}
      viewBox="0 14 400 278" /* sem as sobras de teto e de chão */
      role="img"
      aria-label={night ? 'A casinha à noite, com o abajur aceso' : 'A casinha durante o dia'}
    >
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={skyTop} />
          <stop offset="1" stopColor={skyBottom} />
        </linearGradient>
        <radialGradient id={glow}>
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
      </defs>

      <Wall id={decor.parede} />
      <Floor id={decor.piso} />

      {/* janela */}
      <g transform="translate(36 34)">
        <rect width="116" height="104" rx="8" fill={`url(#${sky})`} />
        {period === 'day' && (
          <g>
            <circle cx="88" cy="26" r="12" fill="#ffe08a" className="sun" />
            <g fill="#fff" opacity="0.9" className="cloud">
              <ellipse cx="34" cy="44" rx="16" ry="7" />
              <ellipse cx="44" cy="39" rx="10" ry="8" />
            </g>
          </g>
        )}
        {period === 'dusk' && <circle cx="58" cy="82" r="20" fill="#ffc98a" opacity="0.9" />}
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
        <View id={decor.vista} period={period} />
        <path d="M58 0 V104 M0 52 H116" stroke="#fffaf7" strokeWidth="5" />
        <rect width="116" height="104" rx="8" fill="none" stroke="#fffaf7" strokeWidth="7" />
        <Curtains id={decor.cortina} />
        {/* parapeito */}
        <rect x="-8" y="104" width="132" height="8" rx="3" fill="#fffaf7" />
      </g>

      {/* cacto no parapeito */}
      <g transform="translate(94 138) scale(1.2)">{plant}</g>

      {!lit('teto') && glowing.teto}
      {!lit('quadro') && glowing.quadro}
      <Sofa id={decor.sofa} />

      {night && <circle cx="366" cy="110" r="70" fill={`url(#${glow})`} className="lamp-glow" />}
      <Lamp id={decor.luminaria} night={night} />

      <Rug id={decor.tapete} />
      {!lit('canto') && glowing.canto}
      <Front id={decor.frente} />

      {/* penumbra da noite: escurece a sala, mas não a luz do abajur */}
      {night && <rect width="400" height="300" className="night-shade" />}
      {night && <circle cx="366" cy="110" r="60" fill={`url(#${glow})`} opacity="0.6" />}
      {/* o que brilha no escuro fica por cima da penumbra */}
      {lit('teto') && glowing.teto}
      {lit('quadro') && glowing.quadro}
      {lit('canto') && glowing.canto}

      {wrappedGifts > 0 && (
        <g transform="translate(46 284) scale(0.85)">
          <SvgButton className="room-gift" label={wrappedGifts === 1 ? 'Abrir presente' : `Abrir presentes (${wrappedGifts} novos)`} onClick={onGiftClick}>
            <GiftBox />
            {wrappedGifts > 1 && <CountBadge x={30} y={-52} count={wrappedGifts} />}
          </SvgButton>
        </g>
      )}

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

/** Abre o bilhete mais antigo. */
function LetterButton({ count, ...rest }: { className: string; count: number; onClick?: () => void; children: ReactNode }) {
  return <SvgButton label={count === 1 ? 'Abrir bilhetinho novo' : `Abrir bilhetinhos (${count} novos)`} {...rest} />;
}

function CountBadge({ x, y, count }: { x: number; y: number; count: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="9" fill="#b5545c" stroke="#fff" strokeWidth="1.5" />
      <text textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="700" fill="#fff">
        {count}
      </text>
    </g>
  );
}

/** Área do desenho clicável e acessível por teclado. */
function SvgButton({ className, label, onClick, children }: { className: string; label: string; onClick?: () => void; children: ReactNode }) {
  return (
    <g
      className={className}
      role="button"
      tabIndex={0}
      aria-label={label}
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
      {count > 1 && <CountBadge x={19} y={-12} count={count} />}
    </g>
  );
}
