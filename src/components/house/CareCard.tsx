import { useState, type ReactNode } from 'react';

export interface CareTab {
  id: string;
  label: string;
  emoji: string;
  /** Bolinha avisando que precisa de atenção. */
  alert?: string | null;
  content: ReactNode;
}

/**
 * Bloco único embaixo do cômodo: os botões trocam o conteúdo sem rolar a tela.
 * Os painéis ocupam o mesmo espaço, então o bloco não muda de tamanho.
 */
export function CareCard({ tabs }: { tabs: CareTab[] }) {
  const [active, setActive] = useState(tabs[0].id);

  return (
    <section className="card care-card">
      <div className="segments" role="tablist" aria-label="O que você quer ver">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={active === t.id}
            aria-controls={`panel-${t.id}`}
            aria-label={t.alert ? `${t.label} (${t.alert})` : t.label}
            className="segment"
            onClick={() => setActive(t.id)}
          >
            <span aria-hidden="true">{t.emoji}</span>
            <span className="segment-label">{t.label}</span>
            {t.alert && <span className="segment-dot" />}
          </button>
        ))}
      </div>
      <div className="care-panels">
        {tabs.map((t) => (
          <div
            key={t.id}
            id={`panel-${t.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${t.id}`}
            className={`care-panel ${active === t.id ? 'is-active' : ''}`}
          >
            {t.content}
          </div>
        ))}
      </div>
    </section>
  );
}
