import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { api, data, messageOf } from '@/lib/api';
import { usePaged } from '@/lib/paged';
import type { Activity } from '@/lib/schema';
import { DataTable } from '@/ui/data-table';
import {
  Badge,
  Button,
  Dialog,
  Field,
  Input,
  PageTitle,
  Problem,
  Sdg,
  Select,
  Textarea,
} from '@/ui/kit';
import { SdgSelect } from '@/ui/sdg-select';

const COSTS = ['Grátis', 'Baixo', 'Médio', 'Alto'];
const TAGS = {
  em_casa: 'Em casa',
  ao_ar_livre: 'Ao ar livre',
  online: 'Online',
  mobilidade_reduzida: 'Mobilidade reduzida',
  em_grupo: 'Em grupo',
} as const;
type Tag = keyof typeof TAGS;
const TONES = [
  { tone: 'positive', label: 'Quando foi feita', hint: 'A pessoa fez a atividade nesse mês.' },
  { tone: 'neutral', label: 'Quando ficou a meio', hint: 'O ODS está a esmorecer.' },
  {
    tone: 'negative',
    label: 'Quando ficou de fora',
    hint: 'Sem culpa: um convite, nunca uma falha.',
  },
] as const;

const schema = z.object({
  title: z.string().trim().min(1, 'Escreve um título.').max(120, 'No máximo 120 caracteres.'),
  description: z
    .string()
    .trim()
    .min(1, 'Escreve uma descrição.')
    .max(1000, 'No máximo 1000 caracteres.'),
  sdg: z.coerce.number().int().min(1).max(17),
  minutes: z.coerce
    .number({ error: 'Indica os minutos.' })
    .int('Usa um número inteiro.')
    .min(1, 'Pelo menos 1 minuto.')
    .max(1440, 'No máximo um dia (1440).'),
  cost: z.coerce.number().int().min(0).max(3),
  accessibility: z.array(z.enum(Object.keys(TAGS) as [Tag, ...Tag[]])),
});

function ActivityForm({ activity, onDone }: { activity: Activity | null; onDone: () => void }) {
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: activity
      ? { ...activity, accessibility: activity.accessibility as Tag[] }
      : { title: '', description: '', sdg: 12, minutes: 10, cost: 0, accessibility: [] as Tag[] },
  });
  const save = useMutation({
    mutationFn: async (body: z.output<typeof schema>) =>
      activity
        ? data(
            await api.activities.PATCH('/activities/{id}', {
              params: { path: { id: activity.id } },
              body,
            }),
          )
        : data(await api.activities.POST('/activities', { body })),
    onSuccess: onDone,
  });
  const e = form.formState.errors;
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
        {(p) => <Textarea {...p} {...form.register('description')} />}
      </Field>
      <Field label="ODS">{(p) => <SdgSelect {...p} {...form.register('sdg')} />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Minutos" error={e.minutes?.message}>
          {(p) => <Input {...p} type="number" min={1} max={1440} {...form.register('minutes')} />}
        </Field>
        <Field label="Custo para a pessoa">
          {(p) => (
            <Select {...p} {...form.register('cost')}>
              {COSTS.map((c, i) => (
                <option key={c} value={i}>
                  {c}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Características</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {Object.entries(TAGS).map(([value, label]) => (
            <label key={value} className="flex min-h-8 items-center gap-2 text-sm">
              <input
                type="checkbox"
                value={value}
                className="size-4 accent-(--brand)"
                {...form.register('accessibility')}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <Problem text={save.isError ? messageOf(save.error) : null} />
      <div className="flex justify-end">
        <Button type="submit" disabled={save.isPending}>
          Guardar
        </Button>
      </div>
    </form>
  );
}

function LetterTexts({ activity }: { activity: Activity }) {
  const texts = useQuery({
    queryKey: ['fragments', activity.id],
    queryFn: async () =>
      data(
        await api.activities.GET('/activities/{id}/letter-fragments', {
          params: { path: { id: activity.id } },
        }),
      ).items,
  });
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: async ({ tone, text }: { tone: (typeof TONES)[number]['tone']; text: string }) => {
      const params = { path: { id: activity.id, tone } };
      if (text)
        await api.activities.PUT('/activities/{id}/letter-fragments/{tone}', {
          params,
          body: { text },
        });
      else await api.activities.DELETE('/activities/{id}/letter-fragments/{tone}', { params });
    },
    onSuccess: (_, { tone }) =>
      setDrafts((d) => Object.fromEntries(Object.entries(d).filter(([key]) => key !== tone))),
  });
  if (texts.isPending) return <p className="text-ink-2">A carregar…</p>;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-ink-2">
        Frases que o «eu de 2030» usa na carta do mês sobre esta atividade. Deixa em branco para não
        usar.
      </p>
      {TONES.map(({ tone, label, hint }) => {
        const saved = texts.data?.find((f) => f.tone === tone)?.text ?? '';
        const text = drafts[tone] ?? saved;
        return (
          <div key={tone} className="flex flex-col gap-2">
            <Field label={label} hint={hint}>
              {(p) => (
                <Textarea
                  {...p}
                  value={text}
                  maxLength={1000}
                  onChange={(e) => setDrafts((d) => ({ ...d, [tone]: e.target.value }))}
                />
              )}
            </Field>
            <Button
              variant="secondary"
              className="self-end"
              disabled={text.trim() === saved || save.isPending}
              onClick={() => save.mutate({ tone, text: text.trim() })}
            >
              Guardar frase
            </Button>
          </div>
        );
      })}
      <Problem text={save.isError ? messageOf(save.error) : null} />
    </div>
  );
}

export function ActivitiesPage() {
  const [q, setQ] = useState('');
  const [sdg, setSdg] = useState('');
  const [retired, setRetired] = useState(false);
  const [editing, setEditing] = useState<Activity | 'new' | null>(null);
  const [texts, setTexts] = useState<Activity | null>(null);
  const { query, rows } = usePaged(['activities', q, sdg, retired], async (cursor) =>
    data(
      await api.activities.GET('/activities', {
        params: {
          query: {
            q: q.trim() || undefined,
            sdg: sdg ? Number(sdg) : undefined,
            includeRetired: retired ? 'true' : undefined,
            limit: 50,
            cursor,
          } as never,
        },
      }),
    ),
  );
  const toggle = useMutation({
    mutationFn: async (a: Activity) =>
      a.active
        ? void (await api.activities.DELETE('/activities/{id}', { params: { path: { id: a.id } } }))
        : void (await api.activities.PATCH('/activities/{id}', {
            params: { path: { id: a.id } },
            body: { active: true },
          })),
  });
  return (
    <>
      <PageTitle
        title="Atividades"
        text="O catálogo de onde saem as sugestões, os sorteios e as cartas."
        action={
          <Button onClick={() => setEditing('new')}>
            <Plus size={18} aria-hidden /> Nova atividade
          </Button>
        }
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_260px_auto] sm:items-center">
        <Input
          type="search"
          aria-label="Procurar atividades"
          placeholder="Procurar"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <SdgSelect
          aria-label="Filtrar por ODS"
          none="Todos os ODS"
          value={sdg}
          onChange={(e) => setSdg(e.target.value)}
        />
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-(--brand)"
            checked={retired}
            onChange={(e) => setRetired(e.target.checked)}
          />{' '}
          Mostrar retiradas
        </label>
      </div>
      <Problem text={toggle.isError ? messageOf(toggle.error) : null} />
      <DataTable<Activity>
        caption="Atividades do catálogo"
        rows={rows}
        query={query}
        empty="Nenhuma atividade com estes filtros."
        columns={[
          { header: 'ODS', cell: ({ row }) => <Sdg n={row.original.sdg} /> },
          {
            header: 'Título',
            cell: ({ row }) => <span className="font-medium">{row.original.title}</span>,
          },
          { header: 'Tempo', cell: ({ row }) => `${row.original.minutes} min` },
          { header: 'Custo', cell: ({ row }) => COSTS[row.original.cost] },
          {
            header: 'Estado',
            cell: ({ row }) =>
              row.original.active ? <Badge tone="good">Ativa</Badge> : <Badge>Retirada</Badge>,
          },
          {
            id: 'actions',
            header: () => <span className="sr-only">Ações</span>,
            cell: ({ row: { original: a } }) => (
              <div className="flex justify-end">
                <Button
                  variant="ghost"
                  onClick={() => setEditing(a)}
                  aria-label={`Editar ${a.title}`}
                >
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setTexts(a)}
                  aria-label={`Frases das cartas de ${a.title}`}
                >
                  Frases
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => toggle.mutate(a)}
                  disabled={toggle.isPending}
                  aria-label={`${a.active ? 'Retirar' : 'Repor'} ${a.title}`}
                >
                  {a.active ? 'Retirar' : 'Repor'}
                </Button>
              </div>
            ),
          },
        ]}
      />
      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Nova atividade' : 'Editar atividade'}
      >
        <ActivityForm
          activity={editing === 'new' ? null : editing}
          onDone={() => setEditing(null)}
        />
      </Dialog>
      <Dialog open={texts !== null} onClose={() => setTexts(null)} title={texts?.title ?? ''}>
        {texts ? <LetterTexts activity={texts} /> : null}
      </Dialog>
    </>
  );
}
