const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** "agora mesmo", "há 5 min", "há 2 h", "há 3 dias" */
export function timeAgo(iso: string, now: number): string {
  const diff = Math.max(0, now - Date.parse(iso));
  if (diff < MIN) return 'agora mesmo';
  if (diff < HOUR) return `há ${Math.floor(diff / MIN)} min`;
  if (diff < DAY) return `há ${Math.floor(diff / HOUR)} h`;
  const days = Math.floor(diff / DAY);
  return days === 1 ? 'há 1 dia' : `há ${days} dias`;
}

/** "1h20", "15 min", "2 dias" — tempo até um instante futuro. */
export function timeUntil(iso: string, now: number): string {
  const diff = Math.max(0, Date.parse(iso) - now);
  if (diff < HOUR) return `${Math.max(1, Math.ceil(diff / MIN))} min`;
  if (diff < DAY) {
    const h = Math.floor(diff / HOUR);
    const m = Math.floor((diff % HOUR) / MIN);
    return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
  }
  const days = Math.round(diff / DAY);
  return days === 1 ? '1 dia' : `${days} dias`;
}

export function isFuture(iso: string | null, now: number): iso is string {
  return !!iso && Date.parse(iso) > now;
}

/** O instante cai no mesmo dia (no fuso do aparelho) que "now"? */
export function isToday(iso: string, now: number): boolean {
  return new Date(iso).toDateString() === new Date(now).toDateString();
}
