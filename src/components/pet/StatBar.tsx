interface Props {
  label: string;
  emoji: string;
  value: number;
  tone: 'food' | 'joy' | 'energy';
}

export function StatBar({ label, emoji, value, tone }: Props) {
  return (
    <div className="stat">
      <div className="stat-head">
        <span>{label}</span>
        <span className="muted">
          <span aria-hidden="true">{emoji}</span> {value}%
        </span>
      </div>
      <div className="stat-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
        <div className={`stat-fill stat-fill--${tone} ${value < 30 ? 'stat-fill--low' : ''}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
