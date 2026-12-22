import { useMutation, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { api, data, messageOf } from '@/lib/api';
import { formatDate, fromField } from '@/lib/format';
import { usePaged } from '@/lib/paged';
import type { Challenge, Group } from '@/lib/schema';
import { SDG_NUMBERS, SDGS } from '@/lib/sdgs';
import { DataTable } from '@/ui/data-table';
import {
  Badge,
  Button,
  Confirm,
  Dialog,
  Field,
  Input,
  PageTitle,
  Problem,
  Sdg,
  Textarea,
} from '@/ui/kit';
import { SdgSelect } from '@/ui/sdg-select';

function GroupForm({ group, onDone }: { group: Group | null; onDone: () => void }) {
  const save = useMutation({
    mutationFn: async (body: { name: string; description: string; sdgs: number[] }) => {
      if (group)
        await api.community.PATCH('/groups/{id}', { params: { path: { id: group.id } }, body });
      else await api.community.POST('/groups', { body });
    },
    onSuccess: onDone,
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    save.mutate({
      name: String(f.get('name')).trim(),
      description: String(f.get('description')).trim(),
      sdgs: f.getAll('sdgs').map(Number),
    });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Nome">
        {(p) => (
          <Input
            {...p}
            name="name"
            defaultValue={group?.name}
            required
            maxLength={80}
            pattern=".*\S.*"
          />
        )}
      </Field>
      <Field label="Descrição">
        {(p) => (
          <Textarea
            {...p}
            name="description"
            defaultValue={group?.description}
            required
            maxLength={1000}
          />
        )}
      </Field>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">ODS do grupo</legend>
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-9">
          {SDG_NUMBERS.map((n) => (
            <label
              key={n}
              title={SDGS[n]}
              className="cursor-pointer rounded-lg p-1 text-center has-checked:bg-brand-subtle has-focus-visible:outline-3 has-focus-visible:outline-(--focus)"
            >
              <Sdg n={n} />
              <input
                type="checkbox"
                name="sdgs"
                value={n}
                defaultChecked={group?.sdgs.includes(n)}
                className="mt-1 size-4 accent-(--brand)"
              />
            </label>
          ))}
        </div>
      </fieldset>
      <Problem text={save.isError ? messageOf(save.error) : null} />
      <Button type="submit" className="self-end" disabled={save.isPending}>
        Guardar
      </Button>
    </form>
  );
}

function Challenges({ group }: { group: Group }) {
  const detail = useQuery({
    queryKey: ['group', group.id],
    queryFn: async () =>
      data(await api.community.GET('/groups/{id}', { params: { path: { id: group.id } } })),
  });
  const [error, setError] = useState<string | null>(null);
  const add = useMutation({
    mutationFn: async (body: {
      title: string;
      target: number;
      sdg: number | null;
      startsAt: string;
      endsAt: string;
    }) =>
      void (await api.community.POST('/groups/{id}/challenges', {
        params: { path: { id: group.id } },
        body,
      })),
  });
  const remove = useMutation({
    mutationFn: async (c: Challenge) =>
      void (await api.community.DELETE('/challenges/{id}', { params: { path: { id: c.id } } })),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const [from, to] = [String(f.get('from')), String(f.get('to'))];
    if (to < from) return setError('O fim tem de ser depois do início.');
    setError(null);
    add.mutate(
      {
        title: String(f.get('title')).trim(),
        target: Number(f.get('target')),
        sdg: f.get('sdg') ? Number(f.get('sdg')) : null,
        startsAt: fromField(`${from}T00:00`),
        endsAt: fromField(`${to}T23:59`),
      },
      { onSuccess: () => form.reset() },
    );
  };
  return (
    <div className="flex flex-col gap-6">
      {detail.isPending ? <p className="text-ink-2">A carregar…</p> : null}
      {detail.data?.challenges.length === 0 ? (
        <p className="text-ink-2">Ainda sem desafios.</p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {detail.data?.challenges.map((c) => (
          <li
            key={c.id}
            className="flex items-center justify-between gap-4 rounded-2xl border border-line p-4"
          >
            <div>
              <p className="font-medium">
                {c.title} {c.completed ? <Badge tone="good">Concluído</Badge> : null}
              </p>
              <p className="text-sm text-ink-2">
                {c.progress} de {c.target} ações{c.sdg ? ` do ODS ${c.sdg}` : ''} ·{' '}
                {formatDate(c.startsAt)} a {formatDate(c.endsAt)}
              </p>
            </div>
            <Button
              variant="ghost"
              aria-label={`Apagar o desafio ${c.title}`}
              disabled={remove.isPending}
              onClick={() => remove.mutate(c)}
            >
              Apagar
            </Button>
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="flex flex-col gap-4 border-t border-line pt-5">
        <h3 className="font-semibold">Novo desafio</h3>
        <Field label="Título">
          {(p) => <Input {...p} name="title" required maxLength={120} pattern=".*\S.*" />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ações a alcançar">
            {(p) => (
              <Input
                {...p}
                name="target"
                type="number"
                min={1}
                max={100000}
                defaultValue={50}
                required
              />
            )}
          </Field>
          <Field label="ODS">{(p) => <SdgSelect {...p} name="sdg" none="Qualquer ODS" />}</Field>
          <Field label="Primeiro dia">
            {(p) => <Input {...p} name="from" type="date" required />}
          </Field>
          <Field label="Último dia">{(p) => <Input {...p} name="to" type="date" required />}</Field>
        </div>
        <Problem text={error ?? (add.isError ? messageOf(add.error) : null)} />
        <Button type="submit" className="self-end" disabled={add.isPending}>
          Criar desafio
        </Button>
      </form>
    </div>
  );
}

export function GroupsPage() {
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Group | 'new' | null>(null);
  const [challenges, setChallenges] = useState<Group | null>(null);
  const [deleting, setDeleting] = useState<Group | null>(null);
  const { query, rows } = usePaged(['groups', q], async (cursor) =>
    data(
      await api.community.GET('/groups', {
        params: { query: { q: q.trim() || undefined, limit: 50, cursor } },
      }),
    ),
  );
  const remove = useMutation({
    mutationFn: async (g: Group) =>
      void (await api.community.DELETE('/groups/{id}', { params: { path: { id: g.id } } })),
    onSuccess: () => setDeleting(null),
  });
  return (
    <>
      <PageTitle
        title="Grupos e desafios"
        text="Comunidades a que as pessoas se juntam, com metas em conjunto."
        action={
          <Button onClick={() => setEditing('new')}>
            <Plus size={18} aria-hidden /> Novo grupo
          </Button>
        }
      />
      <Input
        type="search"
        aria-label="Procurar grupos"
        placeholder="Procurar"
        className="mb-4 sm:max-w-xs"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <DataTable<Group>
        caption="Grupos"
        rows={rows}
        query={query}
        empty="Nenhum grupo."
        columns={[
          {
            header: 'Grupo',
            cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
          },
          {
            header: 'ODS',
            cell: ({ row }) => (
              <span className="flex gap-1">
                {row.original.sdgs.slice(0, 4).map((n) => (
                  <Sdg key={n} n={n} />
                ))}
              </span>
            ),
          },
          { header: 'Membros', accessorKey: 'memberCount' },
          {
            header: 'Desafio a decorrer',
            cell: ({ row }) => row.original.activeChallenge?.title ?? '–',
          },
          {
            id: 'actions',
            header: () => <span className="sr-only">Ações</span>,
            cell: ({ row: { original: g } }) => (
              <div className="flex justify-end">
                <Button
                  variant="ghost"
                  onClick={() => setChallenges(g)}
                  aria-label={`Desafios de ${g.name}`}
                >
                  Desafios
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setEditing(g)}
                  aria-label={`Editar ${g.name}`}
                >
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setDeleting(g)}
                  aria-label={`Apagar ${g.name}`}
                >
                  Apagar
                </Button>
              </div>
            ),
          },
        ]}
      />
      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Novo grupo' : 'Editar grupo'}
      >
        <GroupForm group={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />
      </Dialog>
      <Dialog
        open={challenges !== null}
        onClose={() => setChallenges(null)}
        title={`Desafios de ${challenges?.name ?? ''}`}
      >
        {challenges ? <Challenges group={challenges} /> : null}
      </Dialog>
      <Confirm
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Apagar este grupo?"
        text={`«${deleting?.name ?? ''}», os seus desafios e as ${deleting?.memberCount ?? 0} adesões desaparecem. Os eventos do grupo ficam, sem grupo. Não dá para voltar atrás.`}
        action="Apagar grupo"
        pending={remove.isPending}
        error={remove.isError ? messageOf(remove.error) : null}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </>
  );
}
