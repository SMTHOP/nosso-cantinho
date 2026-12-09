import { STAGE_LABEL, STAGE_THRESHOLDS, THIRST_LABEL, type CactusStage, type CactusStatus } from '../../lib/game';
import { timeAgo, timeUntil } from '../../lib/time';
import { ActionButton } from '../ActionButton';

interface Props {
  cactus: CactusStatus;
  now: number;
  busy: boolean;
  onWater: () => void;
  onSun: () => void;
}

const NEXT: Record<CactusStage, CactusStage | null> = { broto: 'pequeno', pequeno: 'medio', medio: 'grande', grande: null };

export function CactusPanel({ cactus, now, busy, onWater, onSun }: Props) {
  const next = NEXT[cactus.stage];
  const missing = next ? STAGE_THRESHOLDS[next] - cactus.growth : 0;

  function handleWater() {
    // Aviso fofo antes de encharcar: o cacto foi regado há menos de 2 dias.
    if (cactus.thirst === 'hidratado') {
      const ok = window.confirm(
        `O cacto foi regado ${timeAgo(cactus.last_watered_at!, now)} e precisa de pouca água. Regar mesmo assim?`,
      );
      if (!ok) return;
    }
    onWater();
  }

  return (
    <section className="card">
      <h2 className="panel-title">
        🌵 Cacto <span className="muted panel-sub">{STAGE_LABEL[cactus.stage]}{cactus.has_flower ? ' com flor 🌸' : ''}</span>
      </h2>

      <ul className="facts">
        <li>
          <span>Água</span>
          <strong>{THIRST_LABEL[cactus.thirst]}</strong>
        </li>
        <li>
          <span>Última rega</span>
          <strong>{cactus.last_watered_at ? timeAgo(cactus.last_watered_at, now) : 'nunca'}</strong>
        </li>
        {cactus.thirst === 'hidratado' && cactus.water_ideal_from && (
          <li>
            <span>Próxima rega ideal</span>
            <strong>em {timeUntil(cactus.water_ideal_from, now)}</strong>
          </li>
        )}
        {cactus.is_soggy && cactus.soggy_until && (
          <li>
            <span>Seca em</span>
            <strong>{timeUntil(cactus.soggy_until, now)}</strong>
          </li>
        )}
        <li>
          <span>Crescimento</span>
          <strong>{next ? `faltam ${missing} para ${STAGE_LABEL[next].toLowerCase()}` : 'tamanho máximo!'}</strong>
        </li>
        {!cactus.has_flower && (
          <li>
            <span>Regas certinhas seguidas</span>
            <strong>{cactus.good_streak}</strong>
          </li>
        )}
      </ul>

      <p className="muted small">Rega ideal a cada ~3 dias. Sol entre as regas ajuda a crescer mais rápido.</p>

      <div className="actions actions--two">
        <ActionButton
          emoji="💧"
          label="Regar"
          now={now}
          busy={busy}
          readyAt={cactus.is_soggy ? cactus.soggy_until : null}
          onClick={handleWater}
        />
        <ActionButton
          emoji="☀️"
          label="Pôr no sol"
          now={now}
          busy={busy}
          readyAt={cactus.sun_ready_at}
          onClick={onSun}
        />
      </div>
    </section>
  );
}
