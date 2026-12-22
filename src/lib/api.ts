import createClient, { type Middleware } from 'openapi-fetch';

import type { paths as Activities } from './schema/atividades';
import type { paths as Community } from './schema/comunidade';
import type { paths as Notifications } from './schema/notificacoes';
import type { paths as Users } from './schema/utilizadores';
import { roleOf, session, type Tokens } from './session';

/** Same origin as the page (Traefik, or the Vite proxy in development). */
export const BASE = '/api/v1';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

const json = (body: unknown, token?: string): RequestInit => ({
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  },
  body: JSON.stringify(body),
});

/** One refresh at a time: the refresh token rotates, so two parallel ones would end the session. */
let refreshing: Promise<boolean> | null = null;
function refresh(): Promise<boolean> {
  refreshing ??= (async () => {
    const current = session.get();
    if (!current) return false;
    try {
      const res = await fetch(`${BASE}/auth/refresh`, json({ refreshToken: current.refreshToken }));
      if (res.ok) {
        const body = (await res.json()) as { tokens?: Tokens } & Tokens;
        const next = body.tokens ?? body;
        if (session.get() !== current) {
          // Signed out meanwhile: the new tokens must not bring the session back.
          await logout(next);
          return false;
        }
        session.set(next);
        return true;
      }
      if (res.status === 401 || res.status === 403) session.clear({ expired: true });
    } catch {
      // No network: keep the session, the request fails and can be repeated.
    }
    return false;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** `fetch` with the admin token, refreshed once when it has expired. */
export async function authFetch(input: Request): Promise<Response> {
  const send = () => {
    const request = input.clone();
    const token = session.get()?.accessToken;
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    return fetch(request);
  };
  const res = await send();
  if (res.status !== 401 || !session.get()) return res;
  return (await refresh()) ? send() : res;
}

const failures: Middleware = {
  async onResponse({ response }) {
    if (response.ok) return undefined;
    const body = (await response
      .clone()
      .json()
      .catch(() => null)) as { error?: { code?: string } } | null;
    throw new ApiError(response.status, body?.error?.code ?? 'UNKNOWN');
  },
};

function client<P extends object>() {
  const c = createClient<P>({
    baseUrl: `${globalThis.location?.origin ?? ''}${BASE}`,
    fetch: authFetch,
  });
  c.use(failures);
  return c;
}

export const api = {
  activities: client<Activities>(),
  community: client<Community>(),
  notifications: client<Notifications>(),
  users: client<Users>(),
};

/** The data of a call that did not throw. */
export function data<T>(result: { data?: T }): T {
  return result.data as T;
}

/** Signs in and keeps the session only for the admin role; anyone else is signed out at once. */
export async function signIn(email: string, password: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/auth/login`, json({ email, password }));
  } catch {
    throw new ApiError(0, 'NETWORK');
  }
  if (!res.ok) {
    throw new ApiError(
      res.status,
      res.status === 429 ? 'RATE_LIMITED' : res.status < 500 ? 'BAD_CREDENTIALS' : 'NETWORK',
    );
  }
  const { tokens } = (await res.json()) as { tokens: Tokens };
  if (roleOf(tokens.accessToken) !== 'admin') {
    await fetch(
      `${BASE}/auth/logout`,
      json({ refreshToken: tokens.refreshToken }, tokens.accessToken),
    ).catch(() => undefined);
    throw new ApiError(403, 'NOT_ADMIN');
  }
  session.set(tokens);
}

/** Ends a session on the server, so its refresh token cannot be used again (best effort). */
async function logout({ accessToken, refreshToken }: Tokens): Promise<Response | null> {
  return fetch(`${BASE}/auth/logout`, json({ refreshToken }, accessToken)).catch(() => null);
}

export async function signOut(): Promise<void> {
  // A refresh under way has already used the old token: wait for the new one.
  if (refreshing) await refreshing;
  let current = session.get();
  if (!current) return;
  const res = await logout(current);
  // The route needs a valid access token: after a pause it has expired.
  if (res?.status === 401 && (await refresh())) {
    current = session.get();
    if (current) await logout(current);
  }
  session.clear();
}

/** A GraphQL query of the impacto service. */
export async function graphql<T>(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T> {
  const res = await authFetch(
    new Request(`${globalThis.location.origin}${BASE}/graphql`, json({ query, variables })),
  );
  const body = (await res.json().catch(() => null)) as {
    data?: T;
    errors?: { extensions?: { code?: string } }[];
  } | null;
  if (!res.ok || !body?.data || body.errors?.length) {
    throw new ApiError(res.status, body?.errors?.[0]?.extensions?.code ?? 'UNKNOWN');
  }
  return body.data;
}

const MESSAGES: Record<string, string> = {
  NETWORK: 'Não foi possível ligar ao Legacy. Verifica a ligação e tenta de novo.',
  BAD_CREDENTIALS: 'O email ou a palavra-passe não estão certos.',
  RATE_LIMITED: 'Demasiadas tentativas. Espera um pouco e tenta de novo.',
  NOT_ADMIN: 'Esta área é só para a equipa do Legacy.',
  ADMIN_ONLY: 'Esta área é só para a equipa do Legacy.',
  VALIDATION_FAILED: 'Há campos por corrigir.',
  INVALID_DATES: 'O fim tem de ser depois do início.',
  CANCELLED: 'Este evento foi cancelado.',
  REPORT_RESOLVED: 'Esta denúncia já foi resolvida.',
  ADMIN_ACCOUNT: 'A conta de administração não pode ser suspensa.',
};
export function messageOf(error: unknown): string {
  const known = error instanceof ApiError ? MESSAGES[error.code] : undefined;
  return known ?? 'Não foi possível concluir. Tenta de novo.';
}
