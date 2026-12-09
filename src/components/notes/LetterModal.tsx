import { useEffect, useRef } from 'react';
import type { Note } from '../../lib/game';
import { timeAgo } from '../../lib/time';

interface Props {
  note: Note;
  authorName: string;
  now: number;
  onClose: () => void;
}

/** Cartinha aberta em tela cheia. Fecha com o botão, Esc ou clique fora. */
export function LetterModal({ note, authorName, now, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`letter letter--${note.paper} letter--open`}
        role="dialog"
        aria-modal="true"
        aria-label={`Bilhetinho de ${authorName}`}
        onClick={(e) => e.stopPropagation()}
      >
        <p className="letter-body">{note.body}</p>
        <p className="letter-sign">
          — {authorName} <span className="muted">· {timeAgo(note.created_at, now)}</span>
        </p>
        <button ref={closeRef} type="button" className="btn btn-primary" onClick={onClose}>
          Guardar com carinho 💕
        </button>
      </div>
    </div>
  );
}
