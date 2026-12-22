import { useSyncExternalStore } from 'react';

/**
 * The admin session lives only in this module's memory: never in storage, cookies or the URL, so a
 * reload or a closed tab ends it and there is nothing left behind to steal.
 */
export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

let tokens: Tokens | null = null;
/** Why the session ended, for the sign-in page. */
let ended = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const session = {
  get: () => tokens,
  hasEnded: () => ended,
  set(next: Tokens) {
    tokens = next;
    ended = false;
    emit();
  },
  clear({ expired = false } = {}) {
    if (!tokens && !expired) return;
    tokens = null;
    ended = expired;
    emit();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export const useSignedIn = () =>
  useSyncExternalStore(session.subscribe, () => session.get() !== null);

/** Role in the access token. The API checks it again on every request; this only picks the page. */
export function roleOf(accessToken: string): string | null {
  try {
    const payload = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return (JSON.parse(atob(payload)) as { role?: string }).role ?? null;
  } catch {
    return null;
  }
}
