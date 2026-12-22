import { useState, type FormEvent } from 'react';

import { messageOf, signIn } from '@/lib/api';
import { session } from '@/lib/session';
import { Button, Field, Input, Problem } from '@/ui/kit';

export function SignInPage() {
  const [error, setError] = useState<string | null>(
    session.hasEnded() ? 'A sessão terminou. Entra de novo.' : null,
  );
  const [pending, setPending] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    setError(null);
    try {
      await signIn(String(form.get('email')).trim(), String(form.get('password')));
    } catch (err) {
      setError(messageOf(err));
      setPending(false);
    }
  };
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <form onSubmit={(e) => void submit(e)} className="flex w-full max-w-sm flex-col gap-4">
        <div>
          <h1 className="font-title text-3xl font-semibold">Administração</h1>
          <p className="mt-1 text-ink-2">
            Entra com a conta de administração do Legacy. A sessão termina quando fechas ou
            recarregas a página.
          </p>
        </div>
        <Field label="Email">
          {(p) => <Input {...p} name="email" type="email" autoComplete="username" required />}
        </Field>
        <Field label="Palavra-passe">
          {(p) => (
            <Input
              {...p}
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          )}
        </Field>
        <Problem text={error} />
        <Button type="submit" disabled={pending}>
          {pending ? 'A entrar…' : 'Entrar'}
        </Button>
      </form>
    </main>
  );
}
