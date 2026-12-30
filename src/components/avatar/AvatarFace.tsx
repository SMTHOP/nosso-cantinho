import { useId } from 'react';
import { COLORS, HAIR_COLORS, SKINS, type Avatar } from '../../lib/avatar';

const LINE = '#4a3f45';
const HEAD = 'M27 48 C27 30 37 24 50 24 S73 30 73 48 C73 66 63 76 50 76 S27 66 27 48 Z';

/** Rostinho em SVG (100×100). O recorte redondo vem do CSS. */
export function AvatarFace({ avatar }: { avatar: Avatar }) {
  const { color, shirt } = COLORS[avatar.color];

  return (
    <svg className="avatar-face" viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill={color} />
      <HairBack style={avatar.hair} fill={HAIR_COLORS[avatar.hairColor].color} />
      <path d="M18 104 C18 86 33 81 50 81 S82 86 82 104 Z" fill={shirt} />
      <AvatarHead avatar={avatar} />
    </svg>
  );
}

/** Cabelo que fica atrás do corpo (desenhar antes dele). */
export function AvatarHairBack({ avatar }: { avatar: Avatar }) {
  return <HairBack style={avatar.hair} fill={HAIR_COLORS[avatar.hairColor].color} />;
}

/** Pescoço e cabeça, sem fundo: usados no rostinho e nas cenas de carinho. */
export function AvatarHead({ avatar, eyesClosed }: { avatar: Avatar; eyesClosed?: boolean }) {
  const skin = SKINS[avatar.skin].color;
  const hair = HAIR_COLORS[avatar.hairColor].color;

  return (
    <>
      <path d="M42 70 h16 v11 a8 8 0 0 1 -16 0 z" fill={skin} />
      <path d="M42 74 q8 7 16 0 v4 q-8 6 -16 0 z" fill="#000" opacity="0.08" />
      {/* cabeça */}
      <circle cx="26.5" cy="53" r="5" fill={skin} />
      <circle cx="73.5" cy="53" r="5" fill={skin} />
      <path d={HEAD} fill={skin} />
      {/* rosto */}
      {eyesClosed ? (
        <path d="M37.5 52.5 q3.5 -4 7 0 M55.5 52.5 q3.5 -4 7 0" stroke={LINE} strokeWidth="2" fill="none" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="41" cy="52" r="2.7" fill={LINE} />
          <circle cx="59" cy="52" r="2.7" fill={LINE} />
          <circle cx="42" cy="51" r="0.9" fill="#fff" />
          <circle cx="60" cy="51" r="0.9" fill="#fff" />
        </>
      )}
      <ellipse cx="34.5" cy="59.5" rx="4" ry="2.5" fill="#ee7f86" opacity="0.45" />
      <ellipse cx="65.5" cy="59.5" rx="4" ry="2.5" fill="#ee7f86" opacity="0.45" />
      <Beard style={avatar.beard} fill={hair} />
      <path d="M45.5 65.2 q4.5 3.8 9 0" stroke={LINE} strokeWidth="2" fill="none" strokeLinecap="round" />
      <HairFront style={avatar.hair} fill={hair} />
      <Glasses style={avatar.glasses} />
    </>
  );
}

function HairBack({ style, fill }: { style: Avatar['hair']; fill: string }) {
  switch (style) {
    case 'chanel':
      return <path d="M50 17 C28 17 21 32 21 48 C21 58 20 66 23 71 C27 75 36 74 38 72 H62 C64 74 73 75 77 71 C80 66 79 58 79 48 C79 32 72 17 50 17 Z" fill={fill} />;
    case 'medio':
      return <path d="M50 17 C28 17 21 32 21 48 C21 62 17 76 20 86 C28 91 40 88 42 84 H58 C60 88 72 91 80 86 C83 76 79 62 79 48 C79 32 72 17 50 17 Z" fill={fill} />;
    case 'longo':
      return <path d="M50 16 C27 16 20 32 20 48 C20 70 12 88 14 104 H86 C88 88 80 70 80 48 C80 32 73 16 50 16 Z" fill={fill} />;
    case 'cacheado':
      return (
        <g fill={fill}>
          {[[50, 21, 12], [35, 25, 12], [65, 25, 12], [25, 37, 11], [75, 37, 11], [21, 51, 10], [79, 51, 10], [24, 64, 9], [76, 64, 9]].map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
          ))}
        </g>
      );
    case 'coque':
      return <circle cx="50" cy="14" r="10" fill={fill} />;
    default:
      return null;
  }
}

function HairFront({ style, fill }: { style: Avatar['hair']; fill: string }) {
  switch (style) {
    case 'careca':
      return null;
    case 'raspado': // bem rente à cabeça
      return <path d="M26.6 48 C26 29 37 22.5 50 22.5 S74 29 73.4 48 C71.5 46 71 41 69.5 38.5 C65 35 58 34 50 34 S35 35 30.5 38.5 C29 41 28.5 46 26.6 48 Z" fill={fill} opacity="0.88" />;
    case 'curto':
      return <path d="M25.5 49 C22 30 32 17 50 17 C66 17 77 27 74.5 49 C72 46 71.5 41 70 38 C63 38 55 36 50 32 C45 37 37 39 30.5 39 C28.5 42 28 46 25.5 49 Z" fill={fill} />;
    case 'joaozinho': // curtinho, com franja de lado e costeletas
      return <path d="M25 58 C21 34 30 16 52 16 C70 16 79 31 75 58 C73 55 72 50 71.5 43 C62 43 48 40 40 30 C40 37 35 42 29 44 C28.5 50 27.5 55 25 58 Z" fill={fill} />;
    case 'cacheado':
      return (
        <g fill={fill}>
          {[[33, 32, 7.5], [43, 27.5, 8], [54, 27, 8], [65, 31, 7.5]].map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} />
          ))}
        </g>
      );
    case 'coque':
      return <path d="M26 50 C23 30 34 20 50 20 S77 30 74 50 C72 40 63 33 50 33 S28 40 26 50 Z" fill={fill} />;
    case 'chanel': // franja reta
      return <path d="M24 56 C20 32 31 17 50 17 S80 32 76 56 C73 53 72 48 71.5 42.5 C64 44 36 44 28.5 42.5 C28 48 27 53 24 56 Z" fill={fill} />;
    default: // médio e longo: repartido no meio
      return <path d="M24 58 C20 32 31 17 50 17 S80 32 76 58 C72 52 71 44 66 39 C59 37 53 33 50 27 C47 33 41 37 34 39 C29 44 28 52 24 58 Z" fill={fill} />;
  }
}

// Da costeleta ao queixo, com bigode e a boca aparecendo (o segundo traço é o vão da boca).
const BEARD_SHAPE =
  'M27 49 C27.2 66 35 80 50 80 S72.8 66 73 49 C71.4 52 71 56 69.4 60 C67.4 64.4 63.4 64.6 60.4 62 C57.6 59.6 53.4 58.8 50 60.6 C46.6 58.8 42.4 59.6 39.6 62 C36.6 64.6 32.6 64.4 30.6 60 C29 56 28.6 52 27 49 Z' +
  'M42.8 64.6 C45 63.4 47.6 63 50 63.4 C52.4 63 55 63.4 57.2 64.6 C56 69 53.4 70.4 50 70.4 S44 69 42.8 64.6 Z';

function Beard({ style, fill }: { style: Avatar['beard']; fill: string }) {
  const id = `barba${useId().replace(/\W/g, '')}`;
  switch (style) {
    case 'sem':
      return null;
    case 'bigode':
      return (
        <path
          d="M50 59.4 C47.6 57.2 43.4 57.6 41 60 C39.6 61.4 38 61.8 36.6 61 C37.4 64 41 65 44.4 64 C46.8 63.4 48.8 62.4 50 61.2 C51.2 62.4 53.2 63.4 55.6 64 C59 65 62.6 64 63.4 61 C62 61.8 60.4 61.4 59 60 C56.6 57.6 52.4 57.2 50 59.4 Z"
          fill={fill}
        />
      );
    case 'rala': // sombra suave + fiozinhos soltos, sem passar do contorno do rosto
      return (
        <g clipPath={`url(#${id})`}>
          <clipPath id={id}>
            <path d={HEAD} />
          </clipPath>
          <path d={BEARD_SHAPE} fillRule="evenodd" fill={fill} opacity="0.2" />
          <path
            d="M30.5 58 l.4 1.3 M32 62 l.5 1.3 M35.2 64.6 l.4 1.3 M34.6 68.4 l.6 1.1 M38.6 66.2 l.4 1.2 M38.4 70.4 l.7 1 M41.4 69.2 l.5 1.2 M42.6 73 l.7 .9 M46 71.8 l.4 1.2 M47.6 74.2 l.3 1 M50 72 v1.3 M52.4 74.2 l-.3 1 M54 71.8 l-.4 1.2 M57.4 73 l-.7 .9 M58.6 69.2 l-.5 1.2 M61.6 70.4 l-.7 1 M61.4 66.2 l-.4 1.2 M65.4 68.4 l-.6 1.1 M64.8 64.6 l-.4 1.3 M68 62 l-.5 1.3 M69.5 58 l-.4 1.3 M43 60.6 l-.6 .8 M46.4 60.2 l-.4 .9 M53.6 60.2 l.4 .9 M57 60.6 l.6 .8"
            stroke={fill}
            strokeWidth="0.8"
            strokeLinecap="round"
            fill="none"
            opacity="0.5"
          />
        </g>
      );
    case 'cheia': // clareada e com fios, para não virar uma mancha
      return (
        <>
          <path d={BEARD_SHAPE} fillRule="evenodd" fill={fill} />
          <path d={BEARD_SHAPE} fillRule="evenodd" fill="#fff" opacity="0.13" />
          <path
            d="M31.5 64 q1 4 3.6 7 M36.4 67.4 q1.2 3.6 4 6 M42 71.6 q1 2.4 3 4.2 M50 73 v4 M58 71.6 q-1 2.4 -3 4.2 M63.6 67.4 q-1.2 3.6 -4 6 M68.5 64 q-1 4 -3.6 7"
            stroke="#fff"
            strokeWidth="0.9"
            strokeLinecap="round"
            fill="none"
            opacity="0.28"
          />
        </>
      );
  }
}

function Glasses({ style }: { style: Avatar['glasses'] }) {
  if (style === 'sem') return null;
  return (
    <g stroke={LINE} strokeWidth="1.9" fill="#fff" fillOpacity="0.1" strokeLinecap="round">
      {style === 'redondo' ? (
        <>
          <circle cx="40.5" cy="52" r="7.8" />
          <circle cx="59.5" cy="52" r="7.8" />
        </>
      ) : (
        <>
          <rect x="32" y="45.5" width="16.2" height="12.5" rx="3" />
          <rect x="51.8" y="45.5" width="16.2" height="12.5" rx="3" />
        </>
      )}
      <path d={style === 'redondo' ? 'M48.3 51 q1.7 -1.4 3.4 0 M32.7 51 L27 49.5 M67.3 51 L73 49.5' : 'M48.2 50.5 h3.6 M32 50 L27 49 M68 50 L73 49'} fill="none" />
    </g>
  );
}
