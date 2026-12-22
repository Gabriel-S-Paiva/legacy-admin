import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { api, data, messageOf } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { usePaged } from '@/lib/paged';
import type { Report } from '@/lib/schema';
import { Badge, Button, Confirm, PageTitle, Problem, Tabs } from '@/ui/kit';

const TYPES = { proof: 'Prova', comment: 'Comentário', user: 'Pessoa', group: 'Grupo' };

/** What was reported, as it is now. The API types it loosely because it depends on the type. */
function Target({ report }: { report: Report }) {
  const t = report.target as Record<string, string | number | null> | null;
  if (!t) return <p className="text-ink-2">Já não existe.</p>;
  if (report.targetType === 'proof') {
    return (
      <div className="flex flex-wrap gap-4">
        {t.photoUrl ? (
          <img
            src={String(t.photoUrl)}
            alt="Fotografia denunciada"
            className="max-h-56 rounded-2xl"
          />
        ) : null}
        <p>
          {t.title} <span className="text-ink-2">· ODS {t.sdg}</span>
        </p>
      </div>
    );
  }
  if (report.targetType === 'comment')
    return <blockquote className="border-l-2 border-line-strong pl-3">{t.text}</blockquote>;
  if (report.targetType === 'user') return <p>{t.firstName}</p>;
  return (
    <p>
      <strong>{t.name}</strong>
      <br />
      {t.description}
    </p>
  );
}

export function ReportsPage() {
  const [status, setStatus] = useState<'open' | 'resolved'>('open');
  const [removing, setRemoving] = useState<Report | null>(null);
  const { query, rows } = usePaged(['reports', status], async (cursor) =>
    data(
      await api.community.GET('/admin/reports', {
        params: { query: { status, limit: 20, cursor } },
      }),
    ),
  );
  const resolve = useMutation({
    mutationFn: async ({
      report,
      resolution,
    }: {
      report: Report;
      resolution: 'removed' | 'dismissed';
    }) =>
      void (await api.community.PATCH('/admin/reports/{id}', {
        params: { path: { id: report.id } },
        body: { resolution },
      })),
    onSuccess: () => setRemoving(null),
  });
  const failure = query.error ?? (removing ? null : resolve.error);
  return (
    <>
      <PageTitle
        title="Denúncias"
        text="Conteúdo que alguém assinalou. Remove o que quebra as regras; mantém o resto."
      />
      <div className="mb-4">
        <Tabs
          label="Denúncias a mostrar"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'open', label: 'Por resolver' },
            { value: 'resolved', label: 'Resolvidas' },
          ]}
        />
      </div>
      <Problem text={failure ? messageOf(failure) : null} />
      {query.isPending ? (
        <p role="status" className="text-ink-2">
          A carregar…
        </p>
      ) : null}
      {query.isSuccess && rows.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface p-8 text-center text-ink-2">
          {status === 'open' ? 'Está tudo resolvido.' : 'Ainda sem denúncias resolvidas.'}
        </p>
      ) : null}
      <ul className="flex flex-col gap-4">
        {rows.map((r) => (
          <li
            key={r.id}
            className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5"
          >
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
              <Badge tone="info">{TYPES[r.targetType]}</Badge> {formatDateTime(r.createdAt)}
              {r.resolution ? (
                <Badge tone={r.resolution === 'removed' ? 'bad' : 'neutral'}>
                  {r.resolution === 'removed' ? 'Removido' : 'Mantido'}
                </Badge>
              ) : null}
            </div>
            <p>
              <span className="text-ink-2">Motivo:</span> {r.reason}
            </p>
            <Target report={r} />
            {r.status === 'open' ? (
              <div className="flex justify-end gap-3">
                <Button
                  variant="secondary"
                  disabled={resolve.isPending}
                  onClick={() => resolve.mutate({ report: r, resolution: 'dismissed' })}
                >
                  Manter
                </Button>
                {r.targetType === 'user' ? null : (
                  <Button variant="danger" onClick={() => setRemoving(r)}>
                    Remover
                  </Button>
                )}
              </div>
            ) : null}
            {r.targetType === 'user' && r.status === 'open' ? (
              <p className="text-sm text-ink-2">
                Para agir sobre uma pessoa, suspende a conta em Pessoas.
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      {query.hasNextPage ? (
        <Button variant="secondary" className="mt-4" onClick={() => void query.fetchNextPage()}>
          Carregar mais
        </Button>
      ) : null}
      <Confirm
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title="Remover este conteúdo?"
        text={
          removing?.targetType === 'proof'
            ? 'A prova deixa de se ver e os IP que deu são retirados. Não dá para voltar atrás.'
            : 'Deixa de existir para todas as pessoas. Não dá para voltar atrás.'
        }
        action="Remover"
        pending={resolve.isPending}
        error={resolve.isError ? messageOf(resolve.error) : null}
        onConfirm={() => removing && resolve.mutate({ report: removing, resolution: 'removed' })}
      />
    </>
  );
}
