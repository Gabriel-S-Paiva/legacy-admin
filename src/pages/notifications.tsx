import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';

import { api, messageOf } from '@/lib/api';
import {
  Button,
  Card,
  Confirm,
  Field,
  Input,
  PageTitle,
  Problem,
  Select,
  Textarea,
} from '@/ui/kit';

interface Message {
  title: string;
  body: string;
  link: string | null;
}

/** Links the app knows (legacy-mobile/src/lib/notifications/links.ts); others open the inbox. */
const SCREENS = [
  ['', 'Avisos'],
  ['/suggestion', 'Início'],
  ['/sdgs', 'Atividades'],
  ['/comunidade', 'Comunidade'],
  ['/events', 'Mapa de eventos'],
  ['/letters', 'Cartas'],
];

export function NotificationsPage() {
  const [draft, setDraft] = useState<Message | null>(null);
  const [form, setForm] = useState(0);
  const send = useMutation({
    mutationFn: async (body: Message) =>
      void (await api.notifications.POST('/admin/notifications', { body })),
    onSuccess: () => {
      setDraft(null);
      setForm((n) => n + 1);
    },
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (name: string) => String(f.get(name)).trim();
    setDraft({ title: get('title'), body: get('body'), link: get('link') || null });
  };
  return (
    <>
      <PageTitle
        title="Avisos"
        text="Uma mensagem para toda a gente. Usa pouco: a app promete avisos moderados."
      />
      <Card className="max-w-xl">
        <form key={form} onSubmit={submit} className="flex flex-col gap-4">
          <Field label="Título">
            {(p) => <Input {...p} name="title" required maxLength={120} pattern=".*\S.*" />}
          </Field>
          <Field label="Mensagem">
            {(p) => <Textarea {...p} name="body" required maxLength={1000} />}
          </Field>
          <Field label="Ecrã a abrir">
            {(p) => (
              <Select {...p} name="link">
                {SCREENS.map(([link, label]) => (
                  <option key={link} value={link}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button type="submit" className="self-end">
            Rever e enviar
          </Button>
        </form>
        <p role="status" className="mt-2 text-sm text-ink-2">
          {send.isSuccess ? 'Aviso aceite. Está a ser enviado.' : ''}
        </p>
        <Problem text={send.isError && !draft ? messageOf(send.error) : null} />
      </Card>
      <Confirm
        open={draft !== null}
        onClose={() => setDraft(null)}
        title="Enviar a toda a gente?"
        text={`«${draft?.title ?? ''}»: ${draft?.body ?? ''}`}
        action="Enviar aviso"
        pending={send.isPending}
        error={send.isError ? messageOf(send.error) : null}
        onConfirm={() => draft && send.mutate(draft)}
      />
    </>
  );
}
