const number = new Intl.NumberFormat('pt-PT', {
  useGrouping: 'always',
} as Intl.NumberFormatOptions);
const dateTime = new Intl.DateTimeFormat('pt-PT', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Lisbon',
});
const date = new Intl.DateTimeFormat('pt-PT', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Europe/Lisbon',
});
const long = new Intl.DateTimeFormat('pt-PT', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Lisbon',
});

export const formatNumber = (n: number) => number.format(n).replace(/\./g, '\u00a0');
export const formatPercent = (share: number) => `${Math.round(share * 100)}%`;
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
export const formatDate = (iso: string) => date.format(new Date(iso));
export const formatLong = (iso: string) => {
  const text = long.format(new Date(iso));
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const ZONE = 'Europe/Lisbon';
const clock = new Intl.DateTimeFormat('sv-SE', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: ZONE,
});

/** Value of a `datetime-local` field for an instant, in Lisbon time wherever the computer is. */
export const toField = (iso: string) => clock.format(new Date(iso)).replace(' ', 'T');

/** The instant of a field's value, read as Lisbon time. */
export function fromField(value: string): string {
  const wall = Date.parse(`${value}:00Z`);
  // Lisbon is UTC or UTC+1: the offset at that wall time, checked again near the clock changes.
  let instant = wall;
  for (let i = 0; i < 2; i += 1) {
    instant = wall - (Date.parse(`${toField(new Date(instant).toISOString())}:00Z`) - instant);
  }
  return new Date(instant).toISOString();
}

export type Period = 'weeks' | 'month' | 'year';
/** `from` (included) and `to` (excluded) days of a period of the metrics, on the Lisbon calendar. */
export function periodWindow(period: Period, now = new Date()): { from: string; to: string } {
  const [y, m, d] = toField(now.toISOString()).slice(0, 10).split('-').map(Number);
  const day = (year: number, month: number, date: number) =>
    new Date(Date.UTC(year, month - 1, date)).toISOString().slice(0, 10);
  if (period === 'weeks') return { from: day(y, m, d - 27), to: day(y, m, d + 1) };
  if (period === 'month') return { from: day(y, m, 1), to: day(y, m + 1, 1) };
  return { from: day(y, 1, 1), to: day(y + 1, 1, 1) };
}
