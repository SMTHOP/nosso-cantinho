import { isFuture, timeUntil } from '../lib/time';

interface Props {
  emoji: string;
  label: string;
  onClick: () => void;
  /** Quando a ação volta a ficar disponível (cooldown). */
  readyAt?: string | null;
  now: number;
  busy?: boolean;
  disabledReason?: string | null;
}

/** Botão de ação com contagem regressiva do cooldown. */
export function ActionButton({ emoji, label, onClick, readyAt, now, busy, disabledReason }: Props) {
  const cooling = isFuture(readyAt ?? null, now);
  const disabled = busy || cooling || !!disabledReason;
  const hint = disabledReason ?? (cooling ? `em ${timeUntil(readyAt!, now)}` : null);

  return (
    <button type="button" className="action-btn" onClick={onClick} disabled={disabled}>
      <span className="action-emoji" aria-hidden="true">{emoji}</span>
      <span className="action-label">{label}</span>
      {hint && <span className="action-hint">{hint}</span>}
    </button>
  );
}
