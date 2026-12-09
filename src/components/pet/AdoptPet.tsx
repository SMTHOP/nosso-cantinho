import { useState, type FormEvent } from 'react';
import { SPECIES, type PetStatus, type Species } from '../../lib/game';

interface Props {
  pet: PetStatus | null; // null = ninguém sugeriu ainda
  myId: string;
  partnerName: string;
  busy: boolean;
  onPropose: (species: Species, name: string) => void;
  onAccept: () => void;
}

/** Escolha do pet a dois: um sugere espécie + nome, o outro aceita. */
export function AdoptPet({ pet, myId, partnerName, busy, onPropose, onAccept }: Props) {
  const [editing, setEditing] = useState(false);
  const proposal = pet?.status === 'proposed' ? pet : null;
  const mine = proposal?.proposed_by === myId;
  const showForm = !proposal || editing;

  if (!showForm && proposal) {
    const sp = SPECIES.find((s) => s.id === proposal.species);
    return (
      <section className="card adopt">
        <div className="adopt-emoji" aria-hidden="true">{sp?.emoji}</div>
        {mine ? (
          <>
            <h2 className="panel-title">Esperando {partnerName} aceitar…</h2>
            <p>
              Você sugeriu um <strong>{sp?.label.toLowerCase()}</strong> chamado <strong>{proposal.name}</strong>.
            </p>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
              Mudar sugestão
            </button>
          </>
        ) : (
          <>
            <h2 className="panel-title">{partnerName} sugeriu um pet!</h2>
            <p>
              Um <strong>{sp?.label.toLowerCase()}</strong> chamado <strong>{proposal.name}</strong>. Topa?
            </p>
            <div className="row">
              <button type="button" className="btn btn-primary" onClick={onAccept} disabled={busy}>
                Aceitar 💕
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
                Sugerir outro
              </button>
            </div>
          </>
        )}
      </section>
    );
  }

  return (
    <ProposeForm
      initial={proposal}
      busy={busy}
      partnerName={partnerName}
      onCancel={proposal ? () => setEditing(false) : undefined}
      onSubmit={(species, name) => {
        onPropose(species, name);
        setEditing(false);
      }}
    />
  );
}

interface FormProps {
  initial: PetStatus | null;
  busy: boolean;
  partnerName: string;
  onCancel?: () => void;
  onSubmit: (species: Species, name: string) => void;
}

function ProposeForm({ initial, busy, partnerName, onCancel, onSubmit }: FormProps) {
  const [species, setSpecies] = useState<Species>(initial?.species ?? 'gatinho');
  const [name, setName] = useState(initial?.name ?? '');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim()) onSubmit(species, name.trim());
  }

  return (
    <form className="card adopt" onSubmit={handleSubmit}>
      <h2 className="panel-title">Vamos adotar um bichinho?</h2>
      <p className="muted small">Você sugere, {partnerName} aceita. Escolha a dois. 💞</p>

      <div className="species-grid" role="radiogroup" aria-label="Espécie">
        {SPECIES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={species === s.id}
            className={`species-option ${species === s.id ? 'is-selected' : ''}`}
            onClick={() => setSpecies(s.id)}
          >
            <span aria-hidden="true">{s.emoji}</span>
            {s.label}
          </button>
        ))}
      </div>

      <label>
        Nome
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} required placeholder="Ex.: Paçoca" />
      </label>

      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={busy || !name.trim()}>
          Sugerir
        </button>
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
