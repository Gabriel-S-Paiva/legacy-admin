import { useState } from 'react';

import { formatNumber } from '@/lib/format';

export interface Bar {
  label: string;
  value: number;
}

const HEIGHT = 160;

/** One series over time in the brand colour. Hover or focus a bar for its value; table below. */
export function ColumnChart({ bars, unit }: { bars: Bar[]; unit: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...bars.map((b) => b.value));
  const shown = active ?? bars.length - 1;
  return (
    <figure>
      <p className="mb-3 text-sm" aria-live="polite">
        <strong className="text-lg">{formatNumber(bars[shown]?.value ?? 0)}</strong>{' '}
        <span className="text-ink-2">
          {unit}, semana de {bars[shown]?.label}
        </span>
      </p>
      <div
        className="flex items-end gap-0.5 border-b border-line-strong"
        style={{ height: HEIGHT }}
      >
        {bars.map((b, i) => (
          <button
            key={b.label}
            type="button"
            aria-label={`Semana de ${b.label}: ${b.value} ${unit}`}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            className="flex h-full flex-1 items-end justify-center"
          >
            <span
              className={`w-full max-w-6 rounded-t bg-brand transition-opacity ${active !== null && active !== i ? 'opacity-40' : ''}`}
              style={{ height: Math.max(b.value > 0 ? 3 : 0, (b.value / max) * (HEIGHT - 8)) }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1 flex gap-0.5 text-center text-xs text-ink-2" aria-hidden>
        {bars.map((b, i) => (
          <span key={b.label} className="flex-1">
            {(bars.length - 1 - i) % 2 === 0 ? b.label : ''}
          </span>
        ))}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-brand">Ver em tabela</summary>
        <table className="mt-2 w-full">
          <tbody>
            {bars.map((b) => (
              <tr key={b.label} className="border-t border-line">
                <th scope="row" className="py-1 text-left font-normal">
                  {b.label}
                </th>
                <td className="py-1 text-right tabular-nums">{formatNumber(b.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** Ranked amounts, each with its name and value written, so length is never the only signal. */
export function RankedBars({ bars }: { bars: Bar[] }) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  return (
    <ul className="flex flex-col gap-3">
      {bars.map((b) => (
        <li key={b.label}>
          <div className="mb-1 flex justify-between gap-4 text-sm">
            <span>{b.label}</span>
            <span className="font-medium tabular-nums">{formatNumber(b.value)}</span>
          </div>
          <div
            className="h-2.5 rounded bg-brand"
            style={{ width: `${Math.max(b.value > 0 ? 1 : 0, (b.value / max) * 100)}%` }}
          />
        </li>
      ))}
    </ul>
  );
}
