import type { ReactNode } from 'react';
import type { GiftKind } from '../../lib/gifts';

const INK = '#4a3f45';
const HEART = 'M0 6 C-9 -1 -7 -8 -3.2 -8 C-1.2 -8 0 -6 0 -5 C0 -6 1.2 -8 3.2 -8 C7 -8 9 -1 0 6Z';

function Rose({ x, y, s = 1, color, dark }: { x: number; y: number; s?: number; color: string; dark: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-15 -4 Q-17 13 0 16 Q17 13 15 -4 Q8 -15 0 -14 Q-8 -15 -15 -4z" fill={color} />
      <path d="M-15 -4 Q-6 6 0 16 M15 -4 Q8 4 0 16 M-8 -5 Q0 -14 8 -5 Q3 4 -4 0 Q-5 -5 1 -5" fill="none" stroke={dark} strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

const ART: Record<GiftKind, ReactNode> = {
  rosa: (
    <g>
      <path d="M50 44 Q54 68 48 94" fill="none" stroke="#6b9466" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M52 66 q16 -14 24 -3 q-10 12 -24 3z M51 78 q-16 -12 -23 0 q10 10 23 0z" fill="#86b57c" />
      <Rose x={50} y={32} s={1.35} color="#e0677c" dark="#b84a60" />
    </g>
  ),
  buque: (
    <g>
      <path d="M50 94 L28 44 M50 94 L50 40 M50 94 L72 44" stroke="#6b9466" strokeWidth="4" />
      <g fill="#93bd84"><ellipse cx="20" cy="46" rx="11" ry="6" transform="rotate(30 20 46)" /><ellipse cx="80" cy="46" rx="11" ry="6" transform="rotate(-30 80 46)" /></g>
      <Rose x={30} y={36} s={0.95} color="#f3b6ba" dark="#d98b93" />
      <Rose x={70} y={36} s={0.95} color="#f8d68d" dark="#dcae58" />
      <Rose x={50} y={22} s={0.95} color="#cdb9e2" dark="#a890c6" />
      <Rose x={50} y={44} s={1} color="#e0677c" dark="#b84a60" />
      <path d="M22 54 Q50 66 78 54 L60 92 Q50 97 40 92z" fill="#fff6ea" stroke="#ead6c4" strokeWidth="1.5" />
      <path d="M50 78 l-13 -7 v14z M50 78 l13 -7 v14z" fill="#e5989b" /><circle cx="50" cy="78" r="4" fill="#c97c80" />
    </g>
  ),
  chocolate: (
    <g>
      <path d={HEART} transform="translate(50 56) scale(5.4)" fill="#c94f63" />
      <path d={HEART} transform="translate(50 55) scale(4.6)" fill="#fbe3e1" />
      {[[34, 34], [66, 34], [50, 44], [32, 51], [68, 51], [50, 64]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          {i % 2 ? <rect x="-7" y="-6" width="14" height="12" rx="3" fill="#7a4a35" /> : <circle r="7.5" fill={i === 2 ? '#f7ead9' : '#96604a'} />}
          <path d="M-4 1 q2 -4 4 0 t4 0" fill="none" stroke={i === 2 ? '#96604a' : '#e6bf9a'} strokeWidth="1.6" />
        </g>
      ))}
    </g>
  ),
  cafe: (
    <g>
      <g className="steam" fill="none" stroke="#c9b6ab" strokeWidth="3.5" strokeLinecap="round"><path d="M38 30 q-6 -7 0 -13 q5 -6 0 -12 M54 30 q-6 -7 0 -13 q5 -6 0 -12" /></g>
      <ellipse cx="46" cy="88" rx="36" ry="6" fill="#ead6c4" />
      <path d="M68 48 q20 -2 17 14 q-3 14 -21 12" fill="none" stroke="#e5989b" strokeWidth="6" />
      <path d="M18 40 H74 L69 76 Q67 86 57 86 H35 Q25 86 23 76z" fill="#eda7ae" />
      <ellipse cx="46" cy="40" rx="28" ry="7" fill="#fffaf7" /><ellipse cx="46" cy="41" rx="24" ry="5" fill="#8a5a43" />
      <path d={HEART} transform="translate(46 42) scale(0.9 0.5)" fill="#f7ead9" /><path d={HEART} transform="translate(46 65) scale(1.3)" fill="#fffaf7" />
    </g>
  ),
  urso: (
    <g>
      <g fill="#b98258"><circle cx="31" cy="20" r="11" /><circle cx="69" cy="20" r="11" /><ellipse cx="50" cy="74" rx="25" ry="21" /></g>
      <g fill="#e6bf9a"><circle cx="31" cy="20" r="5.5" /><circle cx="69" cy="20" r="5.5" /></g>
      <g fill="#a87049"><circle cx="31" cy="88" r="10" /><circle cx="69" cy="88" r="10" /></g><g fill="#e6bf9a"><circle cx="31" cy="88" r="5" /><circle cx="69" cy="88" r="5" /></g>
      <circle cx="50" cy="36" r="25" fill="#b98258" /><ellipse cx="50" cy="44" rx="12" ry="9" fill="#e6bf9a" />
      <g fill={INK}><circle cx="41" cy="33" r="3" /><circle cx="59" cy="33" r="3" /><ellipse cx="50" cy="40" rx="4" ry="3" /></g><path d="M45 46 q5 5 10 0" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <path d={HEART} transform="translate(50 74) scale(2)" fill="#e0677c" /><g fill="#a87049"><ellipse cx="32" cy="71" rx="8" ry="11" transform="rotate(-50 32 71)" /><ellipse cx="68" cy="71" rx="8" ry="11" transform="rotate(50 68 71)" /></g>
    </g>
  ),
  bolo: (
    <g>
      <rect x="47" y="14" width="6" height="18" rx="2" fill="#a9cbe6" /><path d="M47 20 l6 -3 M47 27 l6 -3" stroke="#fff" strokeWidth="2" /><path className="fire" d="M50 2 q6 6 0 11 q-6 -5 0 -11z" fill="#f5b04c" />
      <rect x="28" y="31" width="44" height="24" rx="5" fill="#fbe3e1" /><path d="M28 38 q0 -8 8 -8 h28 q8 0 8 8 q-3.5 8 -7.5 0 q-3.5 8 -7.5 0 q-3.5 8 -7 0 q-3.5 8 -7 0 q-3.5 8 -7.5 0 q-4 8 -7.5 0z" fill="#e5989b" />
      <rect x="16" y="54" width="68" height="32" rx="6" fill="#f7ead9" /><path d="M16 62 q0 -9 9 -9 h50 q9 0 9 9 q-4 9 -8.5 0 q-4 9 -8.5 0 q-4 9 -8.5 0 q-4 9 -8.5 0 q-4 9 -8.5 0 q-4 9 -8.5 0 q-4 9 -8.5 0 q-4 9 -8.5 0z" fill="#fffaf7" />
      {[28, 42, 58, 72].map((x, i) => <circle key={x} cx={x} cy="77" r="3.2" fill={['#e5989b', '#a9cbe6', '#f6cf86', '#b5c99a'][i]} />)}
      <ellipse cx="50" cy="88" rx="44" ry="6" fill="#d9c3e6" />
    </g>
  ),
  medalha: (
    <g>
      <path d="M30 4 h17 l12 36 h-16z" fill="#8fb4d6" /><path d="M70 4 h-17 l-12 36 h16z" fill="#a9cbe6" />
      <circle cx="50" cy="64" r="29" fill="#dba63f" /><circle cx="50" cy="64" r="23" fill="#f3cf72" />
      <path d="M50 46 l5.3 11.5 12.7 1.4 -9.4 8.6 2.6 12.5 -11.2 -6.3 -11.2 6.3 2.6 -12.5 -9.4 -8.6 12.7 -1.4z" fill="#fff6d8" stroke="#dba63f" strokeWidth="1.5" strokeLinejoin="round" />
    </g>
  ),
  trevo: (
    <g>
      <path d="M50 50 Q54 76 66 92" fill="none" stroke="#5f9160" strokeWidth="5" strokeLinecap="round" />
      {[0, 90, 180, 270].map((d) => (
        <g key={d} transform={`rotate(${d} 50 46) translate(50 28)`}>
          <path d={HEART} transform="translate(0 2) scale(2.5)" fill={d % 180 ? '#86b57c' : '#74a66c'} /><path d="M0 14 V-4" stroke="#dcebd2" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
    </g>
  ),
  cha: (
    <g>
      <g className="steam" fill="none" stroke="#c9b6ab" strokeWidth="3.5" strokeLinecap="round"><path d="M50 22 q-6 -6 0 -11 q4 -5 0 -9" /></g>
      <path d="M76 50 q16 2 20 -14" fill="none" stroke="#9cc1a0" strokeWidth="9" strokeLinecap="round" />
      <path d="M26 46 q-20 -2 -19 15 q2 16 23 15" fill="none" stroke="#9cc1a0" strokeWidth="6" />
      <path d="M24 56 q0 -22 27 -22 t27 22 q0 32 -27 32 t-27 -32z" fill="#b5d6b4" /><path d="M33 37 q18 -12 36 0z" fill="#9cc1a0" /><circle cx="51" cy="28" r="5" fill="#e5989b" />
      <g fill={INK}><circle cx="43" cy="58" r="2.6" /><circle cx="59" cy="58" r="2.6" /></g><path d="M47 64 q4 4 8 0" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" /><g fill="#f49ca5" opacity="0.7"><ellipse cx="37" cy="64" rx="4" ry="2.5" /><ellipse cx="65" cy="64" rx="4" ry="2.5" /></g>
      <ellipse cx="51" cy="90" rx="26" ry="4" fill="#fffaf7" stroke="#e3d3c9" />
    </g>
  ),
  guardachuva: (
    <g>
      <path d="M50 12 V82 q0 11 -10 11 q-9 0 -9 -9" fill="none" stroke="#a07a66" strokeWidth="5" strokeLinecap="round" />
      <path d="M8 52 Q10 12 50 12 T92 52 q-7 -8 -14 0 q-7 -8 -14 0 q-7 -8 -14 0 q-7 -8 -14 0 q-7 -8 -14 0 q-7 -8 -14 0z" fill="#e5989b" />
      <path d="M36 52 Q36 24 50 12 Q64 24 64 52 q-7 -8 -14 0 q-7 -8 -14 0z" fill="#f8d9d9" /><circle cx="50" cy="10" r="3.5" fill="#a07a66" />
      <g fill="#9fd3ee"><path d="M16 66 q-5 9 0 11 q5 -2 0 -11z M82 62 q-5 9 0 11 q5 -2 0 -11z M70 78 q-5 9 0 11 q5 -2 0 -11z" /></g>
    </g>
  ),
  lua: (
    <g>
      <path d="M62 8 A41 41 0 1 0 90 66 A33 33 0 1 1 62 8z" fill="#f5d98a" />
      <g fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round"><path d="M27 53 q4 4 8 0 M38 66 q4 4 8 0" /></g><ellipse cx="26" cy="62" rx="4" ry="2.6" fill="#f2a98f" opacity="0.8" />
      <path d="M76 20 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z M62 42 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#b9a7dc" />
    </g>
  ),
  pombinha: (
    <g>
      <path d="M14 82 L26 56 L38 70z" fill="#e6ebf3" />
      <path d="M24 66 Q28 42 54 42 Q58 24 72 24 Q87 26 86 40 Q84 76 52 80 Q32 82 24 66z" fill="#fff" stroke="#d5dce8" strokeWidth="1.5" />
      <path d="M34 58 Q34 26 14 20 Q18 54 46 70 Q62 66 60 54 Q46 50 34 58z" fill="#eef2f8" stroke="#d5dce8" strokeWidth="1.5" />
      <circle cx="74" cy="36" r="2.8" fill={INK} /><path d="M85 35 l10 4 -10 4z" fill="#f2b45f" /><ellipse cx="70" cy="42" rx="4" ry="2.5" fill="#f49ca5" opacity="0.6" />
      <path d="M92 40 q4 12 -2 20" fill="none" stroke="#6b9466" strokeWidth="2.5" /><g fill="#86b57c"><ellipse cx="97" cy="50" rx="5" ry="2.6" transform="rotate(-30 97 50)" /><ellipse cx="88" cy="54" rx="5" ry="2.6" transform="rotate(40 88 54)" /></g>
      <path d={HEART} transform="translate(44 16) scale(1.2)" fill="#e5989b" /><path d="M46 80 v10 M56 79 v10" stroke="#f2b45f" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
};

/** Desenho de um presente (100×100). */
export function GiftArt({ kind }: { kind: GiftKind }) {
  return <svg className="gift-art" viewBox="-2 -2 104 104" aria-hidden="true">{ART[kind]}</svg>;
}

/** Caixa embrulhada. Origem = chão, centro; a tampa é um grupo à parte para poder voar. */
export function GiftBox() {
  return (
    <g>
      <ellipse rx="34" ry="5" fill="#000" opacity="0.08" />
      <rect x="-27" y="-38" width="54" height="38" rx="4" fill="#f3b6ba" /><rect x="-6" y="-38" width="12" height="38" fill="#fff6ea" />
      <g className="gift-lid">
        <rect x="-32" y="-50" width="64" height="15" rx="4" fill="#e5989b" /><rect x="-6" y="-50" width="12" height="15" fill="#fff6ea" />
        <path d="M0 -50 C-8 -68 -28 -66 -24 -55 C-22 -49 -8 -49 0 -50 C8 -49 22 -49 24 -55 C28 -66 8 -68 0 -50Z" fill="#fff6ea" stroke="#ead6c4" strokeWidth="1.5" /><circle cy="-51" r="5" fill="#f7dfc8" />
      </g>
    </g>
  );
}
