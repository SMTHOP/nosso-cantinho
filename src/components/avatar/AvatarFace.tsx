import { COLORS, HAIR_COLORS, SKINS, type Avatar } from '../../lib/avatar';

const LINE = '#4a3f45';

/** Rostinho em SVG (100×100). O recorte redondo vem do CSS. */
export function AvatarFace({ avatar }: { avatar: Avatar }) {
  const skin = SKINS[avatar.skin].color;
  const hair = HAIR_COLORS[avatar.hairColor].color;
  const { color, shirt } = COLORS[avatar.color];

  return (
    <svg className="avatar-face" viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill={color} />
      <HairBack style={avatar.hair} fill={hair} />
      {/* corpo */}
      <path d="M18 104 C18 86 33 81 50 81 S82 86 82 104 Z" fill={shirt} />
      <path d="M42 70 h16 v11 a8 8 0 0 1 -16 0 z" fill={skin} />
      <path d="M42 74 q8 7 16 0 v4 q-8 6 -16 0 z" fill="#000" opacity="0.08" />
      {/* cabeça */}
      <circle cx="26.5" cy="53" r="5" fill={skin} />
      <circle cx="73.5" cy="53" r="5" fill={skin} />
      <path d="M27 48 C27 30 37 24 50 24 S73 30 73 48 C73 66 63 76 50 76 S27 66 27 48 Z" fill={skin} />
      <Beard style={avatar.beard} fill={hair} />
      {/* rosto */}
      <circle cx="41" cy="52" r="2.7" fill={LINE} />
      <circle cx="59" cy="52" r="2.7" fill={LINE} />
      <circle cx="42" cy="51" r="0.9" fill="#fff" />
      <circle cx="60" cy="51" r="0.9" fill="#fff" />
      <ellipse cx="34.5" cy="59.5" rx="4" ry="2.5" fill="#ee7f86" opacity="0.45" />
      <ellipse cx="65.5" cy="59.5" rx="4" ry="2.5" fill="#ee7f86" opacity="0.45" />
      <path d="M44.5 63 q5.5 5.5 11 0" stroke={LINE} strokeWidth="2" fill="none" strokeLinecap="round" />
      <HairFront style={avatar.hair} fill={hair} />
      <Glasses style={avatar.glasses} />
    </svg>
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

function Beard({ style, fill }: { style: Avatar['beard']; fill: string }) {
  if (style === 'sem') return null;
  if (style === 'bigode') return <path d="M50 58.5 C46 56 40 58 39 62 C44 63 48 62 50 60.5 C52 62 56 63 61 62 C60 58 54 56 50 58.5 Z" fill={fill} />;
  return (
    <path
      d="M27.2 52 C28 68 38 77.5 50 77.5 S72 68 72.8 52 C70.5 58 67 59.5 61 58.5 C56 57 53 58.5 50 58.5 S44 57 39 58.5 C33 59.5 29.5 58 27.2 52 Z"
      fill={fill}
      opacity={style === 'rala' ? 0.32 : 0.95}
    />
  );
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
