import type { QueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  CalendarDays,
  Flag,
  ListChecks,
  LogOut,
  Users,
  UsersRound,
} from 'lucide-react';
import { useEffect } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router';

import { signOut } from './lib/api';
import { useSignedIn } from './lib/session';
import { ActivitiesPage } from './pages/activities';
import { EventsPage } from './pages/events';
import { EventCodesPage } from './pages/event-codes';
import { GroupsPage } from './pages/groups';
import { NotificationsPage } from './pages/notifications';
import { OverviewPage } from './pages/overview';
import { ReportsPage } from './pages/reports';
import { SignInPage } from './pages/sign-in';
import { UsersPage } from './pages/users';

const NAV = [
  { to: '/', label: 'Visão geral', icon: BarChart3 },
  { to: '/atividades', label: 'Atividades', icon: ListChecks },
  { to: '/eventos', label: 'Eventos', icon: CalendarDays },
  { to: '/pessoas', label: 'Pessoas', icon: Users },
  { to: '/grupos', label: 'Grupos e desafios', icon: UsersRound },
  { to: '/denuncias', label: 'Denúncias', icon: Flag },
  { to: '/avisos', label: 'Avisos', icon: Bell },
];

export function App({ client }: { client: QueryClient }) {
  const signedIn = useSignedIn();
  // Nothing of one session stays for the next one.
  useEffect(() => {
    if (!signedIn) client.clear();
  }, [signedIn, client]);
  if (!signedIn) return <SignInPage />;
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="border-line bg-surface max-lg:border-b lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-r">
        <p className="px-6 pt-6 pb-4 font-title text-xl font-semibold">
          Legacy{' '}
          <span className="block font-sans text-xs font-normal text-ink-2">Administração</span>
        </p>
        <nav
          aria-label="Secções"
          className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col"
        >
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-full px-4 text-sm font-medium whitespace-nowrap ${isActive ? 'bg-brand-subtle text-on-brand-subtle' : 'text-ink-2 hover:bg-subtle'}`
              }
            >
              <Icon size={18} aria-hidden />
              {label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex min-h-11 items-center gap-3 rounded-full px-4 text-sm font-medium whitespace-nowrap text-ink-2 hover:bg-subtle lg:mt-auto"
          >
            <LogOut size={18} aria-hidden />
            Terminar sessão
          </button>
        </nav>
      </aside>
      <main className="mx-auto w-full max-w-6xl p-6 lg:p-10">
        <Routes>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/atividades" element={<ActivitiesPage />} />
          <Route path="/eventos" element={<EventsPage />} />
          <Route path="/eventos/:id/codigos" element={<EventCodesPage />} />
          <Route path="/pessoas" element={<UsersPage />} />
          <Route path="/grupos" element={<GroupsPage />} />
          <Route path="/denuncias" element={<ReportsPage />} />
          <Route path="/avisos" element={<NotificationsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
