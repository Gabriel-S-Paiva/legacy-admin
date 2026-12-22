import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { api, data, messageOf } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { usePaged } from '@/lib/paged';
import type { User } from '@/lib/schema';
import { DataTable } from '@/ui/data-table';
import { Badge, Button, Confirm, Input, PageTitle, Problem, Tabs } from '@/ui/kit';

type View = 'all' | 'active' | 'suspended';

export function UsersPage() {
  const [view, setView] = useState<View>('all');
  const [q, setQ] = useState('');
  const [suspending, setSuspending] = useState<User | null>(null);
  const { query, rows } = usePaged(['users', view, q], async (cursor) =>
    data(
      await api.users.GET('/admin/users', {
        params: {
          query: {
            search: q.trim() || undefined,
            status: view === 'all' ? undefined : view,
            limit: 50,
            cursor,
          },
        },
      }),
    ),
  );
  const change = useMutation({
    mutationFn: async ({ user, status }: { user: User; status: 'active' | 'suspended' }) =>
      void (await api.users.PATCH('/admin/users/{id}', {
        params: { path: { id: user.id } },
        body: { status },
      })),
    onSuccess: () => setSuspending(null),
  });
  return (
    <>
      <PageTitle
        title="Pessoas"
        text="Quem tem conta no Legacy. Aqui só se suspende ou repõe: as ações de cada pessoa são privadas."
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs
          label="Contas a mostrar"
          value={view}
          onChange={setView}
          options={[
            { value: 'all', label: 'Todas' },
            { value: 'active', label: 'Ativas' },
            { value: 'suspended', label: 'Suspensas' },
          ]}
        />
        <Input
          type="search"
          aria-label="Procurar por nome ou email"
          placeholder="Nome ou email"
          className="sm:max-w-xs"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <Problem text={change.isError && !suspending ? messageOf(change.error) : null} />
      <DataTable<User>
        caption="Contas"
        rows={rows}
        query={query}
        empty="Nenhuma conta com estes filtros."
        columns={[
          {
            header: 'Nome',
            cell: ({ row }) => (
              <span className="font-medium">{`${row.original.firstName} ${row.original.lastName}`}</span>
            ),
          },
          { header: 'Email', accessorKey: 'email' },
          { header: 'Desde', cell: ({ row }) => formatDate(row.original.createdAt) },
          {
            header: 'Estado',
            cell: ({ row: { original: u } }) =>
              u.role === 'admin' ? (
                <Badge tone="info">Administração</Badge>
              ) : u.status === 'active' ? (
                <Badge tone="good">Ativa</Badge>
              ) : (
                <Badge tone="warn">Suspensa</Badge>
              ),
          },
          {
            id: 'actions',
            header: () => <span className="sr-only">Ações</span>,
            cell: ({ row: { original: u } }) =>
              u.role === 'admin' ? null : (
                <div className="flex justify-end">
                  {u.status === 'active' ? (
                    <Button
                      variant="ghost"
                      aria-label={`Suspender ${u.firstName} ${u.lastName}`}
                      onClick={() => setSuspending(u)}
                    >
                      Suspender
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      aria-label={`Repor ${u.firstName} ${u.lastName}`}
                      disabled={change.isPending}
                      onClick={() => change.mutate({ user: u, status: 'active' })}
                    >
                      Repor
                    </Button>
                  )}
                </div>
              ),
          },
        ]}
      />
      <Confirm
        open={suspending !== null}
        onClose={() => setSuspending(null)}
        title="Suspender esta conta?"
        text={`${suspending?.firstName ?? ''} ${suspending?.lastName ?? ''} deixa de conseguir entrar e o que partilhou deixa de se ver. Podes repor a conta quando quiseres.`}
        action="Suspender conta"
        pending={change.isPending}
        error={change.isError ? messageOf(change.error) : null}
        onConfirm={() => suspending && change.mutate({ user: suspending, status: 'suspended' })}
      />
    </>
  );
}
