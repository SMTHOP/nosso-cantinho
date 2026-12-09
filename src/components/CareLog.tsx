import { LOG_TEXT, type CareLogEntry } from '../lib/game';
import { timeAgo } from '../lib/time';

interface Props {
  entries: CareLogEntry[];
  names: Record<string, string>;
  myId: string;
  now: number;
}

export function CareLog({ entries, names, myId, now }: Props) {
  return (
    <section className="card">
      <h2 className="panel-title">📜 Últimos cuidados</h2>
      {entries.length === 0 ? (
        <p className="muted">Nada por aqui ainda. Que tal começar com um carinho?</p>
      ) : (
        <ul className="care-log">
          {entries.map((e) => (
            <li key={e.id}>
              <strong>{e.actor_id === myId ? 'Você' : (e.actor_id && names[e.actor_id]) || 'Alguém'}</strong>{' '}
              {LOG_TEXT[e.action] ?? e.action}
              <span className="muted"> · {timeAgo(e.created_at, now)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
