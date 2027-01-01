import { useState, type ReactNode } from 'react';
import type { ShopState } from '../../hooks/useShop';
import type { Species } from '../../lib/game';
import { ITEM_LABEL, PET_SLOTS, SLOTS, type Decor, type Slot } from '../../lib/shop';
import { ItemThumb } from './ItemThumb';

interface Props {
  shop: ShopState;
  total: number;
  /** null = ainda sem pet: as roupinhas ficam escondidas. */
  species: Species | null;
  busy: boolean;
  /** A sala com a decoração recebida, para experimentar antes de comprar. */
  renderRoom: (decor: Decor) => ReactNode;
  onBuy: (item: string) => Promise<boolean>;
  onUse: (slot: Slot, item: string | null) => Promise<boolean>;
}

/** Loja: toca num item para experimentar na sala; comprar é um segundo toque. */
export function ShopPanel({ shop, total, species, busy, renderRoom, onBuy, onUse }: Props) {
  const slots = SLOTS.filter((s) => species || !PET_SLOTS.includes(s.id));
  const [slotId, setSlotId] = useState<Slot>(slots[0].id);
  // undefined = nada sendo experimentado; null = experimentando o original.
  const [trying, setTrying] = useState<string | null | undefined>(undefined);

  const slot = slots.find((s) => s.id === slotId) ?? slots[0];
  const items = shop.items.filter((i) => i.slot === slot.id);
  const owned = new Set(shop.purchases.map((p) => p.item_id));
  const inUse = shop.decor[slot.id] ?? null;
  const selected = trying === undefined ? inUse : trying;
  const item = items.find((i) => i.id === selected);
  const missing = item ? item.price - total : 0;

  const preview = { ...shop.decor, [slot.id]: selected ?? undefined };
  const done = (ok: boolean) => ok && setTrying(undefined);

  return (
    <div className="shop">
      <div className="shop-head">
        <section className="card shop-stage">
          <div className="shop-room">{renderRoom(preview)}</div>
          <div className="shop-bar" aria-live="polite">
            <strong>{item ? ITEM_LABEL[item.id] : slot.original}</strong>
            {selected === inUse ? (
              <span className="muted small">{selected ? 'em uso' : 'toque em um item para experimentar'}</span>
            ) : !item || owned.has(item.id) ? (
              <button type="button" className="btn btn-primary" disabled={busy} onClick={async () => done(await onUse(slot.id, item?.id ?? null))}>
                Usar
              </button>
            ) : missing > 0 ? (
              <span className="shop-missing">Faltam {missing.toLocaleString('pt-BR')} 💗</span>
            ) : (
              <button type="button" className="btn btn-primary" disabled={busy} onClick={async () => done(await onBuy(item.id))}>
                Comprar · {item.price.toLocaleString('pt-BR')} 💗
              </button>
            )}
          </div>
        </section>

        <div className="shop-slots" role="group" aria-label="Lugar da casinha">
          {slots.map((s) => (
            <button
              key={s.id}
              type="button"
              className="shop-slot"
              aria-pressed={s.id === slot.id}
              onClick={(e) => {
                setSlotId(s.id);
                setTrying(undefined);
                e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' });
              }}
            >
              <span aria-hidden="true">{s.emoji}</span> {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="shop-grid">
        <ItemCard label={slot.original} tag={inUse === null ? 'em uso' : 'de vocês'} owned selected={selected === null} onClick={() => setTrying(null)}>
          <ItemThumb slot={slot.id} species={species} />
        </ItemCard>
        {items.map((i) => (
          <ItemCard
            key={i.id}
            label={ITEM_LABEL[i.id]}
            tag={i.id === inUse ? 'em uso' : owned.has(i.id) ? 'de vocês' : `${i.price.toLocaleString('pt-BR')} 💗`}
            owned={owned.has(i.id)}
            selected={selected === i.id}
            onClick={() => setTrying(i.id)}
          >
            <ItemThumb slot={slot.id} id={i.id} species={species} />
          </ItemCard>
        ))}
      </div>
    </div>
  );
}

function ItemCard({ label, tag, owned, selected, onClick, children }: { label: string; tag: string; owned: boolean; selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="shop-item" aria-pressed={selected} onClick={onClick}>
      {children}
      <span className="shop-name">{label}</span>
      <span className={`shop-tag ${owned ? 'is-owned' : ''}`}>{tag}</span>
    </button>
  );
}
