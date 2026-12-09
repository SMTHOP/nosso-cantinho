import type { Mood } from '../lib/game';
import type { Profile } from '../lib/types';
import { isToday } from '../lib/time';

interface Props {
  me: Profile;
  partner: Profile | null;
  moods: Mood[];
  now: number;
}

/** Os dois moradores, com o humor do dia de cada um. */
export function Avatars({ me, partner, moods, now }: Props) {
  const moodOf = (id: string) => {
    const m = moods.find((x) => x.user_id === id);
    return m && isToday(m.set_at, now) ? m : null;
  };

  return (
    <div className="avatars">
      <Avatar profile={me} mood={moodOf(me.id)} you />
      <span className="avatars-heart" aria-hidden="true">♥</span>
      {partner ? <Avatar profile={partner} mood={moodOf(partner.id)} /> : <div className="avatar avatar--empty">?</div>}
    </div>
  );
}

function Avatar({ profile, mood, you }: { profile: Profile; mood: Mood | null; you?: boolean }) {
  return (
    <div className="avatar-wrap">
      <div className={`avatar ${you ? 'avatar--me' : 'avatar--partner'}`} aria-hidden="true">
        {profile.display_name.slice(0, 1).toUpperCase()}
        {mood && <span className="avatar-mood">{mood.emoji}</span>}
      </div>
      <span className="avatar-name">
        {profile.display_name}
        {you && <small> (você)</small>}
      </span>
      <span className="avatar-phrase">
        {mood ? mood.phrase || ' ' : <span className="muted">ainda não contou o humor de hoje</span>}
      </span>
    </div>
  );
}
