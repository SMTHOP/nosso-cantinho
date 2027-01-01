// Roupinhas da loja. Origem igual à do PetSprite: cabeça em (0,-54), raio 24.

export function PetNeck({ id }: { id?: string }) {
  switch (id) {
    case 'pescoco_guizo':
      return (
        <g>
          <path d="M-18 -37 Q0 -25 18 -37" fill="none" stroke="#d9616b" strokeWidth="5" strokeLinecap="round" />
          <circle cy="-27" r="5" fill="#f3c553" stroke="#c9973a" /><path d="M-3 -26 h6 M0 -26 v3" stroke="#8f6b23" strokeWidth="1.3" />
        </g>
      );
    case 'pescoco_gravata':
      return (
        <g fill="#5f7fb5">
          <path d="M0 -30 L-14 -38 V-22z M0 -30 L14 -38 V-22z" strokeLinejoin="round" stroke="#5f7fb5" strokeWidth="2" />
          <circle cy="-30" r="4" fill="#48659a" /><g fill="#fff"><circle cx="-9" cy="-30" r="1.4" /><circle cx="9" cy="-30" r="1.4" /></g>
        </g>
      );
    case 'pescoco_bandana':
      return (
        <g>
          <path d="M-20 -37 Q0 -27 20 -37 L2 -13 q-2 2 -4 0z" fill="#dd6b6b" /><path d="M-20 -37 Q0 -27 20 -37" fill="none" stroke="#c05258" strokeWidth="4" strokeLinecap="round" />
          <g fill="#fff"><circle cx="-7" cy="-26" r="1.6" /><circle cx="7" cy="-26" r="1.6" /><circle cy="-20" r="1.6" /></g>
        </g>
      );
    case 'pescoco_cachecol':
      return (
        <g>
          <path d="M8 -32 l10 20 -9 4 -9 -20z" fill="#7fa873" /><path d="M14 -20 l-9 4" stroke="#f7ead9" strokeWidth="3" />
          <path d="M-19 -35 Q0 -24 19 -35" fill="none" stroke="#93bd84" strokeWidth="9" strokeLinecap="round" />
          <path d="M-10 -35 l-2 8 M0 -33 v8 M10 -35 l2 8" stroke="#f7ead9" strokeWidth="3" />
        </g>
      );
    default:
      return null;
  }
}

export function PetHead({ id }: { id?: string }) {
  switch (id) {
    case 'cabeca_laco':
      return (
        <g transform="translate(15 -74) rotate(22)">
          <path d="M0 0 C-6 -10 -16 -9 -14 0 C-16 9 -6 10 0 0 C6 -10 16 -9 14 0 C16 9 6 10 0 0Z" fill="#e0677c" /><circle r="3.8" fill="#c04a60" />
        </g>
      );
    case 'cabeca_flor':
      return (
        <g transform="translate(-15 -72)">
          {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cy="-7" rx="3.2" ry="5.5" fill="#fff" stroke="#eadfd6" strokeWidth="0.5" transform={`rotate(${i * 45})`} />)}
          <circle r="4" fill="#f7c64f" />
        </g>
      );
    case 'cabeca_festa':
      return (
        <g transform="translate(0 -74)">
          <path d="M-13 0 L0 -31 L13 0 Q0 5 -13 0z" fill="#8fbfe0" /><path d="M-9.5 -8 Q0 -3 9.5 -8 L7 -14 Q0 -10 -7 -14z" fill="#f6cf86" /><path d="M-4.5 -20 Q0 -17 4.5 -20 L2.5 -25 h-5z" fill="#e5989b" />
          <circle cy="-32" r="5" fill="#e5989b" />
        </g>
      );
    case 'cabeca_boina':
      return (
        <g transform="translate(-2 -74) rotate(-8)">
          <path d="M0 -14 q2 -5 1 -8" stroke="#a84650" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <ellipse cy="-5" rx="23" ry="10" fill="#c45a63" /><path d="M-15 2 Q0 7 15 2" stroke="#a84650" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'cabeca_oculos':
      return (
        <g>
          <path d="M-23 -58 L23 -58" stroke="#2f2a2d" strokeWidth="2.6" />
          <path d="M-18 -60 h16 v5 a8 7 0 0 1 -16 0z M2 -60 h16 v5 a8 7 0 0 1 -16 0z" fill="#3a3438" /><path d="M-14 -57 l4 0 M6 -57 l4 0" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
        </g>
      );
    case 'cabeca_coroa':
      return (
        <g transform="translate(0 -74)">
          <path d="M-17 1 L-20 -18 L-9 -8 L0 -23 L9 -8 L20 -18 L17 1 Q0 6 -17 1z" fill="#f3c553" stroke="#cf9d35" strokeLinejoin="round" />
          <circle cx="-20" cy="-19" r="2.6" fill="#e0677c" /><circle cy="-24" r="2.8" fill="#8fbfe0" /><circle cx="20" cy="-19" r="2.6" fill="#e0677c" /><circle cy="-4" r="3" fill="#e0677c" />
        </g>
      );
    default:
      return null;
  }
}
