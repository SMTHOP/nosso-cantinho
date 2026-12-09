import { useState, type FormEvent } from 'react';
import { PAPERS, type Note, type Paper } from '../../lib/game';
import { timeAgo } from '../../lib/time';

interface Props {
  notes: Note[];
  myId: string;
  partnerName: string;
  now: number;
  busy: boolean;
  onSend: (body: string, paper: Paper) => Promise<boolean>;
  onOpen: (note: Note) => void;
  onDelete: (note: Note) => void;
}

const MAX = 280;

export function NotesPanel({ notes, myId, partnerName, now, busy, onSend, onOpen, onDelete }: Props) {
  const [body, setBody] = useState('');
  const [paper, setPaper] = useState<Paper>('rosa');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    if (await onSend(body.trim(), paper)) setBody('');
  }

  return (
    <section className="card">
      <h2 className="panel-title">💌 Bilhetinhos</h2>

      <form className={`letter letter--${paper} letter-compose`} onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="note-body">
          Bilhetinho para {partnerName}
        </label>
        <textarea
          id="note-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={MAX}
          rows={3}
          placeholder={`Escreva algo para ${partnerName}…`}
        />
        <div className="compose-bar">
          <div className="paper-picker" role="radiogroup" aria-label="Cor do papel">
            {PAPERS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={paper === p.id}
                aria-label={`Papel ${p.label}`}
                className={`paper-dot paper-dot--${p.id} ${paper === p.id ? 'is-selected' : ''}`}
                onClick={() => setPaper(p.id)}
              />
            ))}
          </div>
          <span className="muted small">{body.length}/{MAX}</span>
          <button type="submit" className="btn btn-primary" disabled={busy || !body.trim()}>
            Enviar
          </button>
        </div>
      </form>

      {notes.length > 0 && (
        <ul className="notes-list">
          {notes.map((n) => {
            const mine = n.author_id === myId;
            const unread = !mine && !n.read_at;
            return (
              <li key={n.id} className={`note-item letter--${n.paper} ${unread ? 'note-item--unread' : ''}`}>
                <button type="button" className="note-open" onClick={() => onOpen(n)}>
                  <span className="note-meta">
                    {mine ? `Você → ${partnerName}` : `${partnerName} → você`} · {timeAgo(n.created_at, now)}
                    {unread && <strong className="note-badge">novo</strong>}
                    {mine && n.read_at && <span className="muted"> · lido ✓</span>}
                  </span>
                  <span className="note-preview">{unread ? 'Toque para abrir 💌' : n.body}</span>
                </button>
                {mine && (
                  <button type="button" className="note-delete" aria-label="Apagar bilhete" onClick={() => onDelete(n)}>
                    ✕
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
