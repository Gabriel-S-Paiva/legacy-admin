import type { ReactNode } from 'react';
import type { UseInfiniteQueryResult } from '@tanstack/react-query';

import { messageOf } from '@/lib/api';

import { Button } from './kit';

export interface Column<T> {
  /** Needed when the header is not a text. */
  id?: string;
  header: string | (() => ReactNode);
  /** Shows a text or number field as it is. */
  accessorKey?: keyof T;
  cell?: (cell: { row: { original: T } }) => ReactNode;
}

export interface DataTableProps<T extends { id: string }> {
  /** Says what the table lists, for screen readers. */
  caption: string;
  columns: Column<T>[];
  rows: T[];
  query: Pick<
    UseInfiniteQueryResult,
    | 'isPending'
    | 'isError'
    | 'error'
    | 'refetch'
    | 'hasNextPage'
    | 'isFetchingNextPage'
    | 'fetchNextPage'
  >;
  empty: string;
}

/** A page-by-page list: the API pages with cursors, so there is "Carregar mais" and no page count. */
export function DataTable<T extends { id: string }>({
  caption,
  columns,
  rows,
  query,
  empty,
}: DataTableProps<T>) {
  const key = (c: Column<T>) => c.id ?? String(c.header);
  if (query.isError) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-8 text-center">
        <p className="mb-4 text-ink-2">{messageOf(query.error)}</p>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          Tentar de novo
        </Button>
      </div>
    );
  }
  return (
    <div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-line text-xs text-ink-2">
            <tr>
              {columns.map((c) => (
                <th key={key(c)} scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                  {typeof c.header === 'string' ? c.header : c.header()}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-line last:border-0 hover:bg-canvas">
                {columns.map((c) => (
                  <td key={key(c)} className="px-4 py-3 align-middle">
                    {c.cell
                      ? c.cell({ row: { original: row } })
                      : c.accessorKey
                        ? String(row[c.accessorKey])
                        : null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {query.isPending || rows.length === 0 ? (
          <p role="status" className="p-8 text-center text-ink-2">
            {query.isPending ? 'A carregar…' : empty}
          </p>
        ) : null}
      </div>
      {query.hasNextPage ? (
        <div className="mt-4 text-center">
          <Button
            variant="secondary"
            onClick={() => void query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
          >
            Carregar mais
          </Button>
        </div>
      ) : null}
    </div>
  );
}
