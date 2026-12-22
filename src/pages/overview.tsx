import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';

import { api, data, graphql, messageOf } from '@/lib/api';
import { formatNumber, formatPercent, periodWindow, type Period } from '@/lib/format';
import { SDGS } from '@/lib/sdgs';
import { ColumnChart, RankedBars } from '@/ui/bars';
import { Card, PageTitle, Problem, Tabs } from '@/ui/kit';

interface Metrics {
  listCompletionRate: number;
  letterOpenRate: number;
  rekindleRate: number;
  avgDistinctSdgs: number;
  exploreCardShare: number;
  validatedShare: number;
  continuityRate: number;
  sdgContinuityRate: number;
  letterEngagementRate: number;
  visibility: { private: number; friends: number; public: number };
}
interface Community {
  validatedActions: number;
  activePeople: number;
  weekly: { weekStart: string; count: number }[];
  topSdgs: { sdg: number; count: number }[];
}

const METRICS = `query ($from: String!, $to: String!) { adminMetrics(from: $from, to: $to) {
  listCompletionRate letterOpenRate rekindleRate avgDistinctSdgs exploreCardShare validatedShare
  continuityRate sdgContinuityRate letterEngagementRate visibility { private friends public } } }`;
const COMMUNITY = `{ communityImpact(period: MONTH) { validatedActions activePeople
  weekly(weeks: 12) { weekStart count } topSdgs(limit: 5) { sdg count } } }`;

function Stat({ value, label, to }: { value: string; label: string; to?: string }) {
  const body = (
    <>
      <span className="block text-3xl font-semibold tracking-tight">{value}</span>
      <span className="text-sm text-ink-2">{label}</span>
    </>
  );
  const box = 'block rounded-2xl border border-line bg-surface p-4';
  return to ? (
    <Link to={to} className={`${box} hover:border-line-strong`}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}

const week = new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'short' });
const n = (value: number | undefined) => (value === undefined ? '–' : formatNumber(value));

export function OverviewPage() {
  const [period, setPeriod] = useState<Period>('weeks');
  const people = useQuery({
    queryKey: ['summary', 'people'],
    queryFn: async () => data(await api.users.GET('/admin/users/summary')),
  });
  const community = useQuery({
    queryKey: ['summary', 'community'],
    queryFn: async () => data(await api.community.GET('/admin/community/summary')),
  });
  const impact = useQuery({
    queryKey: ['summary', 'impact'],
    queryFn: async () => (await graphql<{ communityImpact: Community }>(COMMUNITY)).communityImpact,
  });
  const metrics = useQuery({
    queryKey: ['metrics', period],
    queryFn: async () =>
      (await graphql<{ adminMetrics: Metrics }>(METRICS, periodWindow(period))).adminMetrics,
  });
  const failed = [people, community, impact].find((q) => q.isError);
  const m = metrics.data;
  const p = (share: number | undefined) => (share === undefined ? '–' : formatPercent(share));
  return (
    <>
      <PageTitle
        title="Visão geral"
        text="O que precisa de atenção e como a app está a ser usada. Só números agregados."
      />
      <Problem text={failed ? messageOf(failed.error) : null} />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat
          value={n(community.data?.openReports)}
          label="denúncias por resolver"
          to="/denuncias"
        />
        <Stat
          value={n(community.data?.upcomingEvents)}
          label="eventos por acontecer"
          to="/eventos"
        />
        <Stat value={n(people.data?.total)} label="pessoas com conta" to="/pessoas" />
        <Stat value={n(people.data?.newThisWeek)} label="contas novas em 7 dias" />
        <Stat value={n(impact.data?.activePeople)} label="pessoas ativas este mês" />
        <Stat value={n(impact.data?.validatedActions)} label="ações validadas este mês" />
      </div>
      <div className="mb-10 grid gap-4 lg:grid-cols-2">
        <Card
          title="Ações validadas por semana"
          text="Toda a comunidade, nas últimas doze semanas."
        >
          {impact.data ? (
            <ColumnChart
              unit="ações"
              bars={impact.data.weekly.map((w) => ({
                label: week.format(new Date(`${w.weekStart}T12:00:00Z`)),
                value: w.count,
              }))}
            />
          ) : (
            <p className="text-ink-2">A carregar…</p>
          )}
        </Card>
        <Card title="ODS mais ativos este mês" text="Ações validadas por ODS.">
          {impact.data?.topSdgs.length ? (
            <RankedBars
              bars={impact.data.topSdgs.map((x) => ({
                label: `${x.sdg}. ${SDGS[x.sdg]}`,
                value: x.count,
              }))}
            />
          ) : (
            <p className="text-ink-2">Ainda sem ações este mês.</p>
          )}
        </Card>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-title text-2xl font-semibold">Métricas</h2>
        <Tabs
          label="Período"
          value={period}
          onChange={setPeriod}
          options={[
            { value: 'weeks', label: 'Últimas 4 semanas' },
            { value: 'month', label: 'Este mês' },
            { value: 'year', label: 'Este ano' },
          ]}
        />
      </div>
      <Problem text={metrics.isError ? messageOf(metrics.error) : null} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Stat
          value={p(m?.listCompletionRate)}
          label="das tarefas da lista concluídas em 4 semanas"
        />
        <Stat
          value={m ? m.avgDistinctSdgs.toFixed(1).replace('.', ',') : '–'}
          label="ODS diferentes por pessoa ativa"
        />
        <Stat value={p(m?.rekindleRate)} label="dos ODS apagados voltaram a brilhar" />
        <Stat
          value={p(m?.continuityRate)}
          label="das pessoas ativas num mês voltaram no mês seguinte"
        />
        <Stat
          value={p(m?.sdgContinuityRate)}
          label="dos ODS ativos num mês voltaram no mês seguinte"
        />
        <Stat value={p(m?.exploreCardShare)} label="das cartas escolhidas foram «explorar»" />
        <Stat value={p(m?.letterOpenRate)} label="das cartas abertas" />
        <Stat
          value={p(m?.letterEngagementRate)}
          label="das cartas abertas levaram à escolha de uma atividade em 7 dias"
        />
        <Stat value={p(m?.validatedShare)} label="das provas partilhadas foram validadas" />
      </div>
      {m ? (
        <Card
          className="mt-4"
          title="Como são partilhadas as ações"
          text="Ações do período, por visibilidade."
        >
          <RankedBars
            bars={[
              { label: 'Privada', value: m.visibility.private },
              { label: 'Amigos', value: m.visibility.friends },
              { label: 'Pública', value: m.visibility.public },
            ]}
          />
        </Card>
      ) : null}
    </>
  );
}
