import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BEARDS, COLORS, GLASSES, HAIRS, HAIR_COLORS, BASES, SKINS, guessBase, type Avatar, type Base } from '../../lib/avatar';
import { AvatarFace } from './AvatarFace';

interface Props {
  current: Avatar | null;
  busy: boolean;
  onSave: (avatar: Avatar) => Promise<boolean>;
  onClose: () => void;
}

/** Montador do avatar: a prévia fica fixa no topo enquanto as opções rolam. */
export function AvatarEditor({ current, busy, onSave, onClose }: Props) {
  const [base, setBase] = useState<Base>(current ? guessBase(current) : 'ela');
  const [avatar, setAvatar] = useState<Avatar>(current ?? BASES.ela.start);
  const [touched, setTouched] = useState(!!current);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  /** Sem nada personalizado, carrega o modelo; senão mantém as escolhas (e tira a barba dela). */
  function changeBase(next: Base) {
    setBase(next);
    setAvatar((a) => (!touched ? BASES[next].start : next === 'ela' ? { ...a, beard: 'sem' } : a));
  }

  function pick<K extends keyof Avatar>(part: K, options: Record<Avatar[K], { label: string; color?: string }>, faces?: Avatar[K][]) {
    return (faces ?? (Object.keys(options) as Avatar[K][])).map((id) => {
      const { label, color } = options[id];
      return (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={avatar[part] === id}
          aria-label={label}
          title={label}
          className={color ? 'avatar-swatch' : faces ? 'avatar-option' : 'avatar-chip'}
          onClick={() => {
            setTouched(true);
            setAvatar((a) => ({ ...a, [part]: id }));
          }}
        >
          {color ? (
            <svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="5" fill={color} /></svg>
          ) : (
            <>
              {faces && <AvatarFace avatar={{ ...avatar, [part]: id }} />}
              <span>{label}</span>
            </>
          )}
        </button>
      );
    });
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={box}
        tabIndex={-1}
        className="card avatar-editor"
        role="dialog"
        aria-modal="true"
        aria-label="Montar meu avatar"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="avatar-preview">
          <span className="avatar avatar--big"><AvatarFace avatar={avatar} /></span>
          <div>
            <h2>Seu avatar</h2>
            <div className="avatar-ideas" role="radiogroup" aria-label="Opções para">
              {(Object.keys(BASES) as Base[]).map((id) => (
                <button key={id} type="button" role="radio" aria-checked={base === id} className="avatar-chip" onClick={() => changeBase(id)}>
                  {BASES[id].label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="avatar-parts">
          <Part label="Tom de pele">{pick('skin', SKINS)}</Part>
          <Part label="Cabelo" grid>{pick('hair', HAIRS, BASES[base].hairs)}</Part>
          <Part label="Cor do cabelo">{pick('hairColor', HAIR_COLORS)}</Part>
          <Part label="Óculos">{pick('glasses', GLASSES)}</Part>
          {base === 'ele' && (
            <Part label="Barba" grid>
              {pick('beard', BEARDS, ['sem', 'rala', 'cheia', 'bigode'])}
            </Part>
          )}
          <Part label="Cor favorita">{pick('color', COLORS)}</Part>
        </div>

        <div className="row avatar-buttons">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={async () => (await onSave(avatar)) && onClose()}>
            {busy ? 'Salvando…' : 'Salvar avatar'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Part({ label, grid, children }: { label: string; grid?: boolean; children: ReactNode }) {
  return (
    <div className="avatar-part">
      <span className="muted small">{label}</span>
      <div className={grid ? 'avatar-grid' : 'avatar-row'} role="radiogroup" aria-label={label}>
        {children}
      </div>
    </div>
  );
}
