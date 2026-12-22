import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';

import { api, data, messageOf } from '@/lib/api';
import { formatDateTime, fromField, toField } from '@/lib/format';
import { usePaged } from '@/lib/paged';
import type { AdminEvent } from '@/lib/schema';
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
  Select,
  Tabs,
  Textarea,
} from '@/ui/kit';
import { SdgSelect } from '@/ui/sdg-select';

const text = (max: number, empty: string) =>
  z.string().trim().min(1, empty).max(max, `No máximo ${max} caracteres.`);
const coordinate = (limit: number) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return null;
      const n = Number(v.replace(',', '.'));
      if (Number.isFinite(n) && Math.abs(n) <= limit) return n;
      ctx.addIssue({ code: 'custom', message: `Entre -${limit} e ${limit}.` });
      return z.NEVER;
    });
export const eventSchema = z
  .object({
    title: text(120, 'Escreve um título.'),
    description: text(2000, 'Escreve uma descrição.'),
    sdg: z.coerce.number().int().min(1).max(17),
    place: text(200, 'Indica o local.'),
    organiserName: text(120, 'Indica quem organiza.'),
    startsAt: z.string().min(1, 'Indica o início.'),
    endsAt: z.string().min(1, 'Indica o fim.'),
    latitude: coordinate(90),
    longitude: coordinate(180),
    groupId: z.string().transform((v) => v || null),
  })
  .refine((e) => !e.startsAt || !e.endsAt || e.endsAt > e.startsAt, {
    path: ['endsAt'],
    message: 'O fim tem de ser depois do início.',
  })
  .refine((e) => (e.latitude === null) === (e.longitude === null), {
    path: ['longitude'],
    message: 'Indica as duas coordenadas ou nenhuma.',
  });

function EventForm({ event, onDone }: { event: AdminEvent | null; onDone: () => void }) {
  const groups = useQuery({
    queryKey: ['groups', 'options'],
    queryFn: async () =>
      data(await api.community.GET('/groups', { params: { query: { limit: 100 } } })).items,
  });
  const form = useForm({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: event?.title ?? '',
      description: event?.description ?? '',
      sdg: event?.sdg ?? 14,
      place: event?.place ?? '',
      organiserName: event?.organiserName ?? '',
      startsAt: event ? toField(event.startsAt) : '',
      endsAt: event ? toField(event.endsAt) : '',
      latitude: event?.latitude?.toString() ?? '',
      longitude: event?.longitude?.toString() ?? '',
      groupId: event?.groupId ?? '',
    },
  });
  const save = useMutation({
    mutationFn: async (v: z.output<typeof eventSchema>) => {
      // An unchanged date is sent as it was: cutting its seconds would change the presence codes.
      const date = (field: string, saved?: string) =>
        saved && field === toField(saved) ? saved : fromField(field);
      const body = {
        ...v,
        startsAt: date(v.startsAt, event?.startsAt),
        endsAt: date(v.endsAt, event?.endsAt),
      };
      if (event)
        await api.community.PATCH('/events/{id}', { params: { path: { id: event.id } }, body });
      else await api.community.POST('/events', { body });
    },
    onSuccess: onDone,
  });
  const e = form.formState.errors;
  const [starts, ends] = form.watch(['startsAt', 'endsAt']);
  const moved =
    event !== null && (starts !== toField(event.startsAt) || ends !== toField(event.endsAt));
  return (
    <form
      onSubmit={(ev) => void form.handleSubmit((v) => save.mutate(v))(ev)}
      className="flex flex-col gap-4"
      noValidate
    >
      <Field label="Título" error={e.title?.message}>
        {(p) => <Input {...p} {...form.register('title')} />}
      </Field>
      <Field label="Descrição" error={e.description?.message}>
        {(p) => <Textarea {...p} rows={4} {...form.register('description')} />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Início" hint="Hora de Lisboa." error={e.startsAt?.message}>
          {(p) => <Input {...p} type="datetime-local" {...form.register('startsAt')} />}
        </Field>
        <Field label="Fim" error={e.endsAt?.message}>
          {(p) => <Input {...p} type="datetime-local" {...form.register('endsAt')} />}
        </Field>
      </div>
      {moved ? (
        <p className="rounded-xl bg-gold-subtle px-4 py-3 text-sm text-gold">
          Ao mudar as datas, os códigos QR impressos e as etiquetas NFC deste evento deixam de
          funcionar. Volta a criá-los.
        </p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ODS">{(p) => <SdgSelect {...p} {...form.register('sdg')} />}</Field>
        <Field label="Organizador" error={e.organiserName?.message}>
          {(p) => <Input {...p} {...form.register('organiserName')} />}
        </Field>
      </div>
      <Field label="Local" error={e.place?.message}>
        {(p) => <Input {...p} {...form.register('place')} />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Latitude"
          error={e.latitude?.message}
          hint="Opcional. Sem coordenadas não aparece no mapa."
        >
          {(p) => (
            <Input
              {...p}
              inputMode="decimal"
              placeholder="41.1780"
              {...form.register('latitude')}
            />
          )}
        </Field>
        <Field label="Longitude" error={e.longitude?.message}>
          {(p) => (
            <Input
              {...p}
              inputMode="decimal"
              placeholder="-8.6930"
              {...form.register('longitude')}
            />
          )}
        </Field>
      </div>
      <Field label="Grupo">
        {(p) => (
          <Select {...p} {...form.register('groupId')}>
            <option value="">Sem grupo</option>
            {/* The event's own group, until the list arrives or when it is not in it. */}
            {event?.groupId && !groups.data?.some((g) => g.id === event.groupId) ? (
              <option value={event.groupId}>Grupo atual</option>
            ) : null}
            {groups.data?.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Problem text={save.isError ? messageOf(save.error) : null} />
      <div className="flex justify-end">
        <Button type="submit" disabled={save.isPending}>
          Guardar
        </Button>
      </div>
    </form>
  );
}

type View = 'upcoming' | 'past' | 'cancelled';

export function EventsPage() {
  const [view, setView] = useState<View>('upcoming');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<AdminEvent | 'new' | null>(null);
  const [cancelling, setCancelling] = useState<AdminEvent | null>(null);
  const { query, rows } = usePaged(['events', view, q], async (cursor) =>
    data(
      await api.community.GET('/admin/events', {
        params: {
          query: {
            q: q.trim() || undefined,
            limit: 50,
            cursor,
            ...(view === 'cancelled'
              ? { status: 'cancelled' as const }
              : { when: view, status: 'published' as const }),
          },
        },
      }),
    ),
  );
  const cancel = useMutation({
    mutationFn: async (e: AdminEvent) =>
      void (await api.community.DELETE('/events/{id}', { params: { path: { id: e.id } } })),
    onSuccess: () => setCancelling(null),
  });
  return (
    <>
      <PageTitle
        title="Eventos"
        text="As pessoas inscrevem-se na app. A presença confirma-se com o código QR ou a etiqueta NFC de cada evento."
        action={
          <Button onClick={() => setEditing('new')}>
            <Plus size={18} aria-hidden /> Novo evento
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs
          label="Eventos a mostrar"
          value={view}
          onChange={setView}
          options={[
            { value: 'upcoming', label: 'Por acontecer' },
            { value: 'past', label: 'Passados' },
            { value: 'cancelled', label: 'Cancelados' },
          ]}
        />
        <Input
          type="search"
          aria-label="Procurar eventos"
          placeholder="Procurar"
          className="sm:max-w-xs"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <DataTable<AdminEvent>
        caption="Eventos"
        rows={rows}
        query={query}
        empty="Nenhum evento aqui."
        columns={[
          { header: 'ODS', cell: ({ row }) => <Sdg n={row.original.sdg} /> },
          {
            header: 'Evento',
            cell: ({ row: { original: e } }) => (
              <div className="min-w-52">
                <p className="font-medium">{e.title}</p>
                <p className="text-ink-2">{e.place}</p>
              </div>
            ),
          },
          {
            header: 'Início',
            cell: ({ row }) => (
              <span className="whitespace-nowrap">{formatDateTime(row.original.startsAt)}</span>
            ),
          },
          { header: 'Inscritos', cell: ({ row }) => row.original.enrolledCount },
          { header: 'Presenças', cell: ({ row }) => row.original.attendedCount },
          {
            id: 'actions',
            header: () => <span className="sr-only">Ações</span>,
            cell: ({ row: { original: e } }) =>
              e.status === 'cancelled' ? (
                <Badge>Cancelado</Badge>
              ) : (
                <div className="flex justify-end">
                  <Link
                    to={`/eventos/${e.id}/codigos`}
                    aria-label={`Códigos de ${e.title}`}
                    className="inline-flex min-h-11 items-center rounded-full px-5 text-sm font-semibold text-brand hover:bg-brand-subtle"
                  >
                    Códigos
                  </Link>
                  <Button
                    variant="ghost"
                    onClick={() => setEditing(e)}
                    aria-label={`Editar ${e.title}`}
                  >
                    Editar
                  </Button>
                  {view === 'upcoming' ? (
                    <Button
                      variant="ghost"
                      onClick={() => setCancelling(e)}
                      aria-label={`Cancelar ${e.title}`}
                    >
                      Cancelar
                    </Button>
                  ) : null}
                </div>
              ),
          },
        ]}
      />
      <Dialog
        wide
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Novo evento' : 'Editar evento'}
      >
        <EventForm event={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />
      </Dialog>
      <Confirm
        open={cancelling !== null}
        onClose={() => setCancelling(null)}
        title="Cancelar este evento?"
        text={`«${cancelling?.title ?? ''}» deixa de aparecer na app e quem se inscreveu é avisado. Não dá para voltar atrás.`}
        action="Cancelar evento"
        pending={cancel.isPending}
        error={cancel.isError ? messageOf(cancel.error) : null}
        onConfirm={() => cancelling && cancel.mutate(cancelling)}
      />
    </>
  );
}
