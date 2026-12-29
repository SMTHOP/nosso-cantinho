import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BEARDS, COLORS, GLASSES, HAIRS, HAIR_COLORS, IDEAS, SKINS, type Avatar } from '../../lib/avatar';
import { AvatarFace } from './AvatarFace';

interface Props {
  current: Avatar | null;
  busy: boolean;
  onSave: (avatar: Avatar) => Promise<boolean>;
  onClose: () => void;
}

/** Montador do avatar: a prévia fica fixa no topo enquanto as opções rolam. */
export function AvatarEditor({ current, busy, onSave, onClose }: Props) {
  const [avatar, setAvatar] = useState<Avatar>(current ?? IDEAS[0].avatar);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  function pick<K extends keyof Avatar>(part: K, options: Record<Avatar[K], { label: string; color?: string }>, face?: boolean) {
    return (Object.keys(options) as Avatar[K][]).map((id) => {
      const { label, color } = options[id];
      return (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={avatar[part] === id}
          aria-label={label}
          title={label}
          className={color ? 'avatar-swatch' : face ? 'avatar-option' : 'avatar-chip'}
          onClick={() => setAvatar((a) => ({ ...a, [part]: id }))}
        >
          {color ? (
            <svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="5" fill={color} /></svg>
          ) : (
            <>
              {face && <AvatarFace avatar={{ ...avatar, [part]: id }} />}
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
            <span className="muted small">Comece por uma ideia:</span>
            <div className="avatar-ideas">
              {IDEAS.map((i) => (
                <button key={i.label} type="button" className="avatar-chip" onClick={() => setAvatar(i.avatar)}>
                  {i.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="avatar-parts">
          <Part label="Tom de pele">{pick('skin', SKINS)}</Part>
          <Part label="Cabelo" grid>{pick('hair', HAIRS, true)}</Part>
          <Part label="Cor do cabelo">{pick('hairColor', HAIR_COLORS)}</Part>
          <Part label="Óculos">{pick('glasses', GLASSES)}</Part>
          <Part label="Barba">{pick('beard', BEARDS)}</Part>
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
