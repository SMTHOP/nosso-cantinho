import { useEffect, useRef } from 'react';
import { HEARTS_PER_ACTION, HEART_ACTIONS, HEART_GROUPS, type HeartAction, type HeartStatus } from '../../lib/hearts';

interface Props {
  hearts: HeartStatus;
  myId: string;
  partnerId: string | undefined;
  partnerName: string;
  /** Ausente = loja ainda indisponível. */
  onShop?: () => void;
  onClose: () => void;
}

/** O cofrinho do casal e a listinha do que ainda dá coração hoje. */
export function HeartsModal({ hearts, myId, partnerId, partnerName, onShop, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const doneBy = (id: string | undefined) => new Set(hearts.today.filter((h) => h.user_id === id).map((h) => h.action));
  const mine = doneBy(myId);
  const theirs = doneBy(partnerId);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div ref={box} tabIndex={-1} className="card hearts-modal" role="dialog" aria-modal="true" aria-label="Nossos corações" onClick={(e) => e.stopPropagation()}>
        <header className="hearts-head">
          <p className="hearts-total"><span aria-hidden="true">💗</span> {hearts.total.toLocaleString('pt-BR')}</p>
          <h2>Nossos corações</h2>
          <p className="muted small">Cada ação dá {HEARTS_PER_ACTION} corações por dia para cada um. A lista recomeça à meia-noite.</p>
        </header>

        <div className="hearts-list">
          <table>
            <thead>
              <tr>
                <th scope="col">Hoje</th>
                <th scope="col">Você<small>{mine.size}/{HEART_ACTIONS.length}</small></th>
                <th scope="col"><span className="hearts-name">{partnerName}</span><small>{theirs.size}/{HEART_ACTIONS.length}</small></th>
              </tr>
            </thead>
            {HEART_GROUPS.map((group) => (
              <tbody key={group.title}>
                <tr><th scope="colgroup" colSpan={3} className="hearts-group">{group.title}</th></tr>
                {group.items.map((item) => (
                  <tr key={item.id}>
                    <th scope="row"><span aria-hidden="true">{item.emoji}</span> {item.label}</th>
                    <Mark done={mine} action={item.id} />
                    <Mark done={theirs} action={item.id} />
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>

        <div className="row">
          {onShop && <button type="button" className="btn btn-primary" onClick={onShop}>Ir à loja 🛍️</button>}
          <button type="button" className="btn btn-ghost" onClick={onClose}>Fechar</button>
        </div>
      </div>
    </div>
  );
}

function Mark({ done, action }: { done: Set<HeartAction>; action: HeartAction }) {
  const ok = done.has(action);
  return (
    <td>
      <span className={`heart-mark ${ok ? 'is-done' : ''}`} aria-hidden="true">{ok ? '♥' : '♡'}</span>
      <span className="sr-only">{ok ? 'ganhou' : 'ainda não'}</span>
    </td>
  );
}
