import { useState, type FormEvent } from 'react';
import { MOOD_EMOJIS, type Mood } from '../../lib/game';
import { isToday } from '../../lib/time';

interface Props {
  myMood: Mood | null;
  now: number;
  busy: boolean;
  onSave: (emoji: string, phrase: string) => void;
}

/** Escolha do humor: abre direto na edição, com o de hoje já marcado. */
export function MoodPicker({ myMood, now, busy, onSave }: Props) {
  const today = myMood && isToday(myMood.set_at, now) ? myMood : null;
  const [emoji, setEmoji] = useState(today?.emoji ?? '');
  const [phrase, setPhrase] = useState(today?.phrase ?? '');
  const changed = emoji !== (today?.emoji ?? '') || phrase.trim() !== (today?.phrase ?? '');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!emoji) return;
    onSave(emoji, phrase.trim());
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
        <button type="submit" className="btn btn-primary" disabled={busy || !emoji || !changed}>
          {today ? 'Atualizar humor' : 'Salvar'}
        </button>
      </div>
    </form>
  );
}
