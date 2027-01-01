import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

interface Props {
  unread: number;
  myMood: string | null;
  partnerMood: string | null;
  partnerName: string;
  /** A loja só aparece depois que os dados dela chegam. */
  shop: boolean;
}

/** Menu fixo embaixo. A aba de humor já mostra o emoji de hoje, sem abrir. */
export function TabBar({ unread, myMood, partnerMood, partnerName, shop }: Props) {
  const moodLabel = [
    myMood ? `você está ${myMood}` : 'você ainda não contou',
    partnerMood && `${partnerName} está ${partnerMood}`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <nav className="tabbar" aria-label="Menu principal">
      <Tab to="/" label="Casinha" icon="🏡" />
      <Tab
        to="/bilhetes"
        label="Bilhetes"
        aria={unread ? `Bilhetes, ${unread} ${unread === 1 ? 'novo' : 'novos'}` : 'Bilhetes'}
        icon="💌"
        badge={unread > 0 && <span className="tab-badge">{unread > 9 ? '9+' : unread}</span>}
      />
      <Tab to="/carinhos" label="Carinhos" icon="🤗" />
      {shop && <Tab to="/loja" label="Loja" icon="🛍️" />}
      <Tab
        to="/humor"
        label={myMood ? 'Humor' : 'Humor?'}
        aria={`Humor: ${moodLabel}`}
        icon={myMood ?? <span className="tab-mood-empty">+</span>}
        badge={partnerMood && <span className="tab-partner-mood">{partnerMood}</span>}
      />
    </nav>
  );
}

function Tab({ to, label, aria, icon, badge }: { to: string; label: string; aria?: string; icon: ReactNode; badge?: ReactNode }) {
  return (
    <NavLink to={to} end className="tab" aria-label={aria ?? label}>
      <span className="tab-icon">
        {icon}
        {badge}
      </span>
      <span className="tab-label">{label}</span>
    </NavLink>
  );
}
