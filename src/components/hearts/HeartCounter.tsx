import { useEffect, useRef, useState } from 'react';

interface Props {
  total: number;
  onClick: () => void;
}

/** Saldo no topo. Quando sobe (por mim ou pela outra pessoa), solta um "+1". */
export function HeartCounter({ total, onClick }: Props) {
  const previous = useRef(total);
  const [gain, setGain] = useState<{ key: number; amount: number } | null>(null);

  useEffect(() => {
    const amount = total - previous.current;
    previous.current = total;
    if (amount > 0) setGain({ key: total, amount });
  }, [total]);

  return (
    <button
      type="button"
      className="heart-counter"
      onClick={onClick}
      aria-label={`${total} ${total === 1 ? 'coração' : 'corações'} no cofrinho. Ver como ganhar`}
    >
      <span key={gain?.key} className={gain ? 'heart-bump' : undefined} aria-hidden="true">💗</span>
      <strong>{total.toLocaleString('pt-BR')}</strong>
      {gain && (
        <span key={`gain-${gain.key}`} className="heart-gain" aria-hidden="true" onAnimationEnd={() => setGain(null)}>
          +{gain.amount} 💗
        </span>
      )}
    </button>
  );
}
