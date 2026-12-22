import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { api, ApiError, signIn, signOut } from './api';
import { roleOf, session } from './session';

const jwt = (role: string) => `h.${btoa(JSON.stringify({ sub: 'x', role }))}.s`;
const reply = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const fetchMock = vi.fn<typeof fetch>();
const path = (call: Parameters<typeof fetch>) =>
  new URL(call[0] instanceof Request ? call[0].url : String(call[0]), 'http://x').pathname;

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  session.clear();
});
afterEach(() => vi.unstubAllGlobals());

it('keeps the session for the admin only, and in memory only', async () => {
  const tokens = { accessToken: jwt('admin'), refreshToken: 'r' };
  fetchMock.mockResolvedValueOnce(reply(200, { tokens }));
  await signIn('a@b.pt', 'x');
  expect(session.get()).toEqual(tokens);
  expect(localStorage.length + sessionStorage.length).toBe(0);
  expect(document.cookie).toBe('');
});

it('signs any other account out at once', async () => {
  fetchMock
    .mockResolvedValueOnce(reply(200, { tokens: { accessToken: jwt('user'), refreshToken: 'r' } }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  await expect(signIn('a@b.pt', 'x')).rejects.toMatchObject({ code: 'NOT_ADMIN' });
  expect(fetchMock.mock.calls.map(path)).toEqual(['/api/v1/auth/login', '/api/v1/auth/logout']);
  expect(session.get()).toBeNull();
});

it('refreshes an expired token once, even for parallel requests, and repeats them', async () => {
  session.set({ accessToken: 'old', refreshToken: 'r1' });
  let refreshes = 0;
  fetchMock.mockImplementation(async (input, init) => {
    if (path([input, init]).endsWith('/refresh')) {
      refreshes += 1;
      return reply(200, { tokens: { accessToken: 'new', refreshToken: 'r2' } });
    }
    const token = (input as Request).headers.get('Authorization');
    return token === 'Bearer new' ? reply(200, { total: 1 }) : reply(401);
  });
  const results = await Promise.all([1, 2, 3].map(() => api.users.GET('/admin/users/summary')));
  expect(results.map((r) => r.data)).toEqual([{ total: 1 }, { total: 1 }, { total: 1 }]);
  expect(refreshes).toBe(1);
  expect(session.get()?.refreshToken).toBe('r2');
});

it('ends the session when the refresh is refused', async () => {
  session.set({ accessToken: 'old', refreshToken: 'r1' });
  fetchMock.mockImplementation(async () => reply(401, { error: { code: 'TOKEN_EXPIRED' } }));
  await expect(api.users.GET('/admin/users/summary')).rejects.toBeInstanceOf(ApiError);
  expect(session.get()).toBeNull();
  expect(session.hasEnded()).toBe(true);
});

it('reads the role of a token and survives garbage', () => {
  expect(roleOf(jwt('admin'))).toBe('admin');
  expect(roleOf('garbage')).toBeNull();
});

it('stays signed out when a refresh ends during the sign-out, and revokes the last token', async () => {
  session.set({ accessToken: 'old', refreshToken: 'r1' });
  let answer: (r: Response) => void = () => {};
  const revoked: string[] = [];
  fetchMock.mockImplementation(async (input, init) => {
    const p = path([input, init]);
    if (p.endsWith('/refresh')) return new Promise<Response>((resolve) => (answer = resolve));
    if (p.endsWith('/logout')) {
      revoked.push((JSON.parse(String(init?.body)) as { refreshToken: string }).refreshToken);
      return new Response(null, { status: 204 });
    }
    return reply(401);
  });
  const request = api.users.GET('/admin/users/summary').catch(() => null);
  await vi.waitFor(() => expect(fetchMock.mock.calls.map(path)).toContain('/api/v1/auth/refresh'));
  const leaving = signOut();
  answer(reply(200, { tokens: { accessToken: 'new', refreshToken: 'r2' } }));
  await Promise.all([request, leaving]);
  expect(session.get()).toBeNull();
  expect(revoked).toEqual(['r2']);
});

it('revokes the session on the server also after the access token has expired', async () => {
  session.set({ accessToken: 'old', refreshToken: 'r1' });
  const revoked: string[] = [];
  fetchMock.mockImplementation(async (input, init) => {
    if (path([input, init]).endsWith('/refresh'))
      return reply(200, { tokens: { accessToken: 'new', refreshToken: 'r2' } });
    const auth = (init?.headers as Record<string, string>).Authorization;
    if (auth !== 'Bearer new') return reply(401);
    revoked.push(String(init?.body));
    return new Response(null, { status: 204 });
  });
  await signOut();
  expect(revoked).toEqual(['{"refreshToken":"r2"}']);
  expect(session.get()).toBeNull();
});
