import { useEffect, useRef, useState } from 'react';
import { GIFTS, giftText, type Gift } from '../../lib/gifts';
import { timeAgo } from '../../lib/time';
import { GiftArt, GiftBox } from './GiftArt';

interface Props {
  gift: Gift;
  mine: boolean;
  partnerName: string;
  now: number;
  /** Desembrulhou agora (só para presente recebido e ainda fechado). */
  onUnwrap: () => void;
  onGiveBack: () => void;
  onClose: () => void;
}

const LID_MS = 700;

/** Presente em tela cheia: embrulhado até a pessoa tocar, depois o mimo com o recado. */
export function GiftModal({ gift, mine, partnerName, now, onUnwrap, onGiveBack, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<'wrapped' | 'opening' | 'open'>(mine || gift.opened_at ? 'open' : 'wrapped');
  const info = GIFTS[gift.kind];
  const who = mine ? 'Você' : partnerName;

  useEffect(() => {
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (stage !== 'opening') return;
    const t = window.setTimeout(() => setStage('open'), LID_MS);
    return () => window.clearTimeout(t);
  }, [stage]);

  const unwrap = () => {
    if (stage !== 'wrapped') return;
    setStage('opening');
    onUnwrap();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div ref={box} tabIndex={-1} className="card gift-modal" role="dialog" aria-modal="true" aria-label={`Presente de ${who}`} onClick={(e) => e.stopPropagation()}>
        {stage === 'open' ? (
          <>
            <div className="gift-reveal"><GiftArt kind={gift.kind} /></div>
            <p className="muted small">{mine ? `Você mandou para ${partnerName}` : `${partnerName} te deu`}</p>
            <h2>{info.label}</h2>
            <p className="gift-message">“{giftText(gift)}”</p>
            <p className="muted small">{timeAgo(gift.created_at, now)}{mine && (gift.opened_at ? ' · aberto ✓' : ' · ainda embrulhado')}</p>
            <div className="row">
              <button type="button" className="btn btn-primary" onClick={onClose}>{mine ? 'Fechar' : 'Guardar na estante'}</button>
              {!mine && <button type="button" className="btn btn-ghost" onClick={onGiveBack}>Mandar um também</button>}
            </div>
          </>
        ) : (
          <>
            <button type="button" className={`gift-wrapped ${stage === 'opening' ? 'is-opening' : ''}`} aria-label="Abrir o presente" onClick={unwrap}>
              <svg viewBox="-45 -78 90 88" aria-hidden="true"><GiftBox /></svg>
            </button>
            <h2>{partnerName} te mandou um presente!</h2>
            <button type="button" className="btn btn-primary" disabled={stage === 'opening'} onClick={unwrap}>Abrir 🎁</button>
          </>
        )}
      </div>
    </div>
  );
}
