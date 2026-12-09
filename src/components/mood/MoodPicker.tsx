import { useState, type FormEvent } from 'react';
import { MOOD_EMOJIS, type Mood } from '../../lib/game';
import { isToday } from '../../lib/time';

interface Props {
  myMood: Mood | null;
  now: number;
  busy: boolean;
  onSave: (emoji: string, phrase: string) => void;
}

/** "Como você está hoje?" — aberto se ainda não contou hoje; compacto se já contou. */
export function MoodPicker({ myMood, now, busy, onSave }: Props) {
  const setToday = !!myMood && isToday(myMood.set_at, now);
  const [open, setOpen] = useState(false);
  const [emoji, setEmoji] = useState(myMood?.emoji ?? '');
  const [phrase, setPhrase] = useState(myMood?.phrase ?? '');

  if (setToday && !open) {
    return (
      <section className="card mood-compact">
        <span className="mood-compact-emoji" aria-hidden="true">{myMood.emoji}</span>
        <div className="mood-compact-text">
          <span className="muted small">Seu humor hoje</span>
          <span>{myMood.phrase || 'Sem frase'}</span>
        </div>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(true)}>
          Mudar
        </button>
      </section>
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!emoji) return;
    onSave(emoji, phrase.trim());
    setOpen(false);
  }

  return (
    <form className="card mood-form" onSubmit={handleSubmit}>
      <h2 className="panel-title">Como você está hoje?</h2>
      <div className="emoji-grid" role="radiogroup" aria-label="Humor">
        {MOOD_EMOJIS.map((m) => (
          <button
            key={m.emoji}
            type="button"
            role="radio"
            aria-checked={emoji === m.emoji}
            aria-label={m.label}
            title={m.label}
            className={`emoji-option ${emoji === m.emoji ? 'is-selected' : ''}`}
            onClick={() => setEmoji(m.emoji)}
          >
            {m.emoji}
          </button>
        ))}
      </div>
      <label>
        Uma frase curtinha (opcional)
        <input value={phrase} onChange={(e) => setPhrase(e.target.value)} maxLength={60} placeholder="Ex.: dia corrido, mas feliz" />
      </label>
      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={busy || !emoji}>
          Salvar
        </button>
        {setToday && (
          <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
