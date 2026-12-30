import { useEffect, useRef } from 'react';
import type { Avatar } from '../../lib/avatar';
import { AFFECTIONS, type AffectionKind } from '../../lib/affection';
import { AffectionScene } from './AffectionScene';

interface Props {
  kind: AffectionKind;
  /** Eu que mandei (retribuindo) ou recebi? */
  mine: boolean;
  /** Outros carinhos que chegaram junto. */
  others: number;
  myAvatar: Avatar | null;
  partnerAvatar: Avatar | null;
  partnerName: string;
  busy: boolean;
  onGiveBack: () => void;
  onClose: () => void;
}

/** Carinho recebido em tela cheia, com botão para retribuir. */
export function AffectionModal({ kind, mine, others, myAvatar, partnerAvatar, partnerName, busy, onGiveBack, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const info = AFFECTIONS[kind];
  const text = mine ? `Você ${info.sent(partnerName)}` : `${partnerName} ${info.received}`;

  useEffect(() => {
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div ref={box} tabIndex={-1} className="card aff-modal" role="dialog" aria-modal="true" aria-label={text} onClick={(e) => e.stopPropagation()}>
        <AffectionScene
          key={mine ? 'mine' : 'theirs'}
          kind={kind}
          from={mine ? myAvatar : partnerAvatar}
          to={mine ? partnerAvatar : myAvatar}
          label={text}
        />
        <h2>{text} {info.emoji}</h2>
        {others > 0 && <p className="muted small">e mais {others === 1 ? '1 carinho' : `${others} carinhos`} enquanto você estava fora</p>}
        <div className="row">
          {!mine && (
            <button type="button" className="btn btn-primary" disabled={busy} onClick={onGiveBack}>
              {info.giveBack}
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {mine ? 'Fechar' : 'Guardar no coração'}
          </button>
        </div>
      </div>
    </div>
  );
}
