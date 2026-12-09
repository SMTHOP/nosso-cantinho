export type DayPeriod = 'day' | 'dusk' | 'night';

/** Dia das 7h às 17h, entardecer/amanhecer nas bordas, noite no resto. */
export function dayPeriod(date: Date): DayPeriod {
  const h = date.getHours();
  if (h >= 7 && h < 17) return 'day';
  if ((h >= 17 && h < 19) || (h >= 5 && h < 7)) return 'dusk';
  return 'night';
}
