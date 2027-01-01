import { useState, type FormEvent } from 'react';
import type { GiftState } from '../../hooks/useGifts';
import { GIFTS, GIFT_KINDS, giftText, type Gift, type GiftKind } from '../../lib/gifts';
import { timeAgo } from '../../lib/time';
import { GiftArt } from './GiftArt';

interface Props {
  gifts: GiftState;
  /** Saldo do cofrinho. */
  total: number;
  myId: string;
  partnerName: string;
  now: number;
  busy: boolean;
  onSend: (kind: GiftKind, message: string) => Promise<boolean>;
  onOpen: (gift: Gift) => void;
  onMore: () => void;
}

const MAX = 140;

/** Mandar presente, estante do que eu ganhei e histórico dos dois. */
export function GiftsPanel({ gifts, total, myId, partnerName, now, busy, onSend, onOpen, onMore }: Props) {
  const [kind, setKind] = useState<GiftKind>('rosa');
  const [message, setMessage] = useState('');
  const kinds = GIFT_KINDS.filter((k) => gifts.prices[k] !== undefined).sort((a, b) => gifts.prices[a]! - gifts.prices[b]!);
  const price = gifts.prices[kind] ?? 0;
  const missing = price - total;
  const shelf = gifts.shelf.filter((g) => g.sender_id !== myId).sort((a, b) => GIFT_KINDS.indexOf(a.kind) - GIFT_KINDS.indexOf(b.kind));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (await onSend(kind, message.trim())) setMessage('');
  }

  return (
    <>
      <form className="card gift-form" onSubmit={handleSubmit}>
        <h2 className="panel-title">Mandar um presente para {partnerName}</h2>
        <div className="gift-grid" role="group" aria-label="Escolha o presente">
          {kinds.map((k) => (
            <button key={k} type="button" className="gift-option" aria-pressed={k === kind} onClick={() => setKind(k)}>
              <GiftArt kind={k} />
              <span>{GIFTS[k].label}</span>
              <span className="shop-tag">{gifts.prices[k]} 💗</span>
            </button>
          ))}
        </div>
        <label>
          <span className="gift-label">Recado <span>{message.length}/{MAX}</span></span>
          <input value={message} onChange={(e) => setMessage(e.target.value)} maxLength={MAX} placeholder={GIFTS[kind].says} />
        </label>
        <p className="muted small">Se deixar em branco, vai: “{GIFTS[kind].says}”</p>
        <button type="submit" className="btn btn-primary" disabled={busy || missing > 0}>
          {missing > 0 ? `Faltam ${missing} 💗` : `Mandar ${GIFTS[kind].label.toLowerCase()} · ${price} 💗`}
        </button>
      </form>

      <section className="card">
        <h2 className="panel-title">Minha estante</h2>
        {shelf.length === 0 ? (
          <p className="muted">Os presentes que você abrir ficam guardados aqui.</p>
        ) : (
          <ul className="gift-shelf">
            {shelf.map((g) => (
              <li key={g.kind}>
                <GiftArt kind={g.kind} />
                <span>{GIFTS[g.kind].label}{g.total > 1 && <strong> ×{g.total}</strong>}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {gifts.items.length > 0 && (
        <section className="card">
          <h2 className="panel-title">Nossos presentes</h2>
          <ul className="gift-log">
            {gifts.items.map((g) => {
              const mine = g.sender_id === myId;
              const wrapped = !mine && !g.opened_at;
              return (
                <li key={g.id}>
                  <button type="button" className={wrapped ? 'is-wrapped' : undefined} onClick={() => onOpen(g)}>
                    {wrapped ? <span className="gift-emoji" aria-hidden="true">🎁</span> : <GiftArt kind={g.kind} />}
                    <span className="gift-info">
                      <span className="note-meta">
                        {mine ? `Você → ${partnerName}` : `${partnerName} → você`} · {timeAgo(g.created_at, now)}
                        {mine && g.opened_at && ' · aberto ✓'}
                        {wrapped && <strong className="note-badge">novo</strong>}
                      </span>
                      <span className="note-preview">{wrapped ? 'Toque para abrir' : giftText(g)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {gifts.hasMore && <button type="button" className="link-btn" onClick={onMore}>Ver mais antigos</button>}
        </section>
      )}
    </>
  );
}
