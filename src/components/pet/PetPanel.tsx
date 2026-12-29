import { MOOD_LABEL, PET_ACTIONS, type PetAction, type PetStatus } from '../../lib/game';
import { isFuture, timeUntil } from '../../lib/time';
import { ActionButton } from '../ActionButton';
import { StatBar } from './StatBar';

interface Props {
  pet: PetStatus;
  now: number;
  busy: boolean;
  onAction: (action: PetAction | 'wake', rpc: string) => void;
}

export function PetPanel({ pet, now, busy, onAction }: Props) {
  const sleeping = pet.is_sleeping && isFuture(pet.sleeping_until, now);

  return (
    <>
      <h2 className="panel-title">
        {pet.name} <span className="muted panel-sub">está {MOOD_LABEL[pet.mood]}{sleeping && ` · acorda em ${timeUntil(pet.sleeping_until!, now)}`}</span>
      </h2>

      <div className="stats">
        <StatBar label="Barriguinha" emoji="🍽️" value={pet.hunger} tone="food" />
        <StatBar label="Felicidade" emoji="💖" value={pet.happiness} tone="joy" />
        <StatBar label="Energia" emoji="⚡" value={pet.energy} tone="energy" />
      </div>

      <div className="actions">
        {PET_ACTIONS.map((a) =>
          sleeping && a.id === 'sleep' ? (
            <ActionButton key={a.id} emoji="☀️" label="Acordar" now={now} busy={busy} onClick={() => onAction('wake', 'wake_pet')} />
          ) : (
            <ActionButton
              key={a.id}
              emoji={a.emoji}
              label={a.label}
              now={now}
              busy={busy}
              readyAt={pet[a.readyKey] as string | null}
              disabledReason={sleeping && a.id !== 'pet' ? 'dormindo' : null}
              onClick={() => onAction(a.id, a.rpc)}
            />
          ),
        )}
      </div>
    </>
  );
}
