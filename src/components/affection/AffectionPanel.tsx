import { useEffect, useState } from 'react';
import type { Avatar } from '../../lib/avatar';
import { AFFECTIONS, AFFECTION_KINDS, type Affection, type AffectionKind } from '../../lib/affection';
import { timeAgo } from '../../lib/time';
import { AffectionScene } from './AffectionScene';

interface Props {
  items: Affection[];
  total: number;
  /** Lista indisponível (ex.: sem internet). */
  error: boolean;
  myId: string;
  myAvatar: Avatar | null;
  partnerAvatar: Avatar | null;
  partnerName: string;
  now: number;
  busy: boolean;
  onSend: (kind: AffectionKind) => Promise<boolean>;
}

const PLAY_MS = 5000;

/** Aba de carinhos: palco com os dois, botões e histórico. */
export function AffectionPanel({ items, total, error, myId, myAvatar, partnerAvatar, partnerName, now, busy, onSend }: Props) {
  const [playing, setPlaying] = useState<{ kind: AffectionKind; key: number } | null>(null);

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setPlaying(null), PLAY_MS);
    return () => window.clearTimeout(t);
  }, [playing]);

  async function send(kind: AffectionKind) {
    if (await onSend(kind)) setPlaying({ kind, key: Date.now() });
  }

  return (
    <>
      <section className="card aff-card">
        <AffectionScene
          key={playing?.key ?? 'idle'}
          kind={playing?.kind ?? null}
          from={myAvatar}
          to={partnerAvatar}
          label={playing ? `Você ${AFFECTIONS[playing.kind].sent(partnerName)}` : `Você e ${partnerName}`}
        />
        <h2 className="panel-title">Mandar um carinho para {partnerName}</h2>
        <div className="aff-actions">
          {AFFECTION_KINDS.map((kind) => (
            <button key={kind} type="button" className="action-btn" disabled={busy} onClick={() => send(kind)}>
              <span className="action-emoji" aria-hidden="true">{AFFECTIONS[kind].emoji}</span>
              <span className="action-label">{AFFECTIONS[kind].label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 className="panel-title">
          Nossos carinhos {total > 0 && <span className="muted panel-sub">· {total} até agora 💕</span>}
        </h2>
        {error && <p className="form-error">Não foi possível atualizar os carinhos.</p>}
        {!error && items.length === 0 && <p className="muted">Nenhum ainda. Que tal começar com um abraço?</p>}
        <ul className="care-log">
          {items.slice(0, 10).map((a) => {
            const mine = a.sender_id === myId;
            const info = AFFECTIONS[a.kind];
            return (
              <li key={a.id}>
                {info?.emoji ?? '💕'} <strong>{mine ? 'Você' : partnerName}</strong>{' '}
                {info ? (mine ? info.sent(partnerName) : info.received) : 'mandou um carinho'}
                <span className="muted"> · {timeAgo(a.created_at, now)}{mine && a.seen_at && ' · visto'}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
