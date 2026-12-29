import { STAGE_LABEL, STAGE_THRESHOLDS, THIRST_LABEL, type CactusStage, type CactusStatus } from '../../lib/game';
import { timeAgo, timeUntil } from '../../lib/time';
import { ActionButton } from '../ActionButton';
import { CactusName } from './CactusName';

interface Props {
  cactus: CactusStatus;
  now: number;
  busy: boolean;
  onWater: () => void;
  onSun: () => void;
  onRename: (name: string) => Promise<boolean>;
}

const NEXT: Record<CactusStage, CactusStage | null> = { broto: 'pequeno', pequeno: 'medio', medio: 'grande', grande: null };

export function CactusPanel({ cactus, now, busy, onWater, onSun, onRename }: Props) {
  const next = NEXT[cactus.stage];
  const missing = next ? STAGE_THRESHOLDS[next] - cactus.growth : 0;

  // Uma linha só: quando seca (se encharcado) ou quando é a próxima rega ideal.
  const nextWater =
    cactus.is_soggy && cactus.soggy_until
      ? timeUntil(cactus.soggy_until, now)
      : cactus.thirst === 'hidratado' && cactus.water_ideal_from
        ? `em ${timeUntil(cactus.water_ideal_from, now)}`
        : 'pode regar agora';

  function handleWater() {
    // Aviso fofo antes de encharcar: o cacto foi regado há menos de 2 dias.
    if (cactus.thirst === 'hidratado') {
      const ok = window.confirm(
        `${cactus.name || 'O cacto'} tomou água ${timeAgo(cactus.last_watered_at!, now)} e precisa de pouca água. Regar mesmo assim?`,
      );
      if (!ok) return;
    }
    onWater();
  }

  return (
    <>
      <CactusName
        name={cactus.name}
        detail={`${STAGE_LABEL[cactus.stage]}${cactus.has_flower ? ' com flor 🌸' : ''}`}
        busy={busy}
        onRename={onRename}
      />

      <ul className="facts">
        <li>
          <span>Água</span>
          <strong>{THIRST_LABEL[cactus.thirst]}</strong>
        </li>
        <li>
          <span>Última rega</span>
          <strong>{cactus.last_watered_at ? timeAgo(cactus.last_watered_at, now) : 'nunca'}</strong>
        </li>
        <li>
          <span>{cactus.is_soggy ? 'Seca em' : 'Próxima rega'}</span>
          <strong>{nextWater}</strong>
        </li>
        <li>
          <span>Crescimento</span>
          <strong>{next ? `faltam ${missing} para ${STAGE_LABEL[next].toLowerCase()}` : 'tamanho máximo!'}</strong>
        </li>
      </ul>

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
    </>
  );
}
