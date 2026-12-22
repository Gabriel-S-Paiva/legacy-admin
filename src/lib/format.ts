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

/** Value of a `datetime-local` field for an instant, in this computer's time, and back. */
export function toField(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
export const fromField = (value: string) => new Date(value).toISOString();

export type Period = 'weeks' | 'month' | 'year';
/** `from` (included) and `to` (excluded) days of a period of the metrics. */
export function periodWindow(period: Period, now = new Date()): { from: string; to: string } {
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const day = (x: Date) => toField(x.toISOString()).slice(0, 10);
  if (period === 'weeks')
    return { from: day(new Date(y, m, d - 27)), to: day(new Date(y, m, d + 1)) };
  if (period === 'month') return { from: day(new Date(y, m, 1)), to: day(new Date(y, m + 1, 1)) };
  return { from: day(new Date(y, 0, 1)), to: day(new Date(y + 1, 0, 1)) };
}
