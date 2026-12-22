import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import {
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';

import { SDGS, sdgIcon } from '@/lib/sdgs';

const cx = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(' ');

const VARIANTS = {
  primary: 'bg-brand text-on-brand hover:bg-brand-strong',
  secondary: 'border border-line-strong bg-surface text-ink hover:bg-subtle',
  ghost: 'text-brand hover:bg-brand-subtle',
  danger: 'border border-danger text-danger hover:bg-danger-subtle',
};

export function Button({
  variant = 'primary',
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        className,
      )}
      {...rest}
    />
  );
}

export function Card({
  title,
  text,
  action,
  children,
  className,
}: {
  title?: string;
  text?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx('rounded-2xl border border-line bg-surface p-5', className)}>
      {title ? (
        <header className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold">{title}</h2>
            {text ? <p className="text-sm text-ink-2">{text}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}

const TONES = {
  neutral: 'bg-subtle text-ink-2',
  good: 'bg-brand-subtle text-on-brand-subtle',
  info: 'bg-info-subtle text-info',
  warn: 'bg-gold-subtle text-gold',
  bad: 'bg-danger-subtle text-danger',
};
export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        'inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

const CONTROL =
  'w-full min-h-11 rounded-xl border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-2 aria-invalid:border-danger';

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: (props: {
    id: string;
    'aria-invalid': boolean;
    'aria-describedby'?: string;
  }) => ReactNode;
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': !!error,
        'aria-describedby': note ? `${id}-note` : undefined,
      })}
      {note ? (
        <p id={`${id}-note`} className={cx('text-xs', error ? 'text-danger' : 'text-ink-2')}>
          {note}
        </p>
      ) : null}
    </div>
  );
}
export const Input = (
  props: InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement> },
) => <input {...props} className={cx(CONTROL, props.className)} />;
export const Textarea = (
  props: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: React.Ref<HTMLTextAreaElement> },
) => <textarea rows={3} {...props} className={cx(CONTROL, 'py-2.5', props.className)} />;
export const Select = (
  props: SelectHTMLAttributes<HTMLSelectElement> & { ref?: React.Ref<HTMLSelectElement> },
) => <select {...props} className={cx(CONTROL, props.className)} />;

export function Tabs<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            'min-h-9 rounded-full px-4 text-sm font-medium',
            o.value === value ? 'bg-ink text-canvas' : 'bg-subtle text-ink hover:bg-line',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <RadixDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-[#0f182b]/45" />
        <RadixDialog.Content
          aria-describedby={undefined}
          className={cx(
            'fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-raised p-6 shadow-xl',
            wide ? 'max-w-3xl' : 'max-w-xl',
          )}
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <RadixDialog.Title className="font-title text-xl font-semibold">
              {title}
            </RadixDialog.Title>
            <RadixDialog.Close
              aria-label="Fechar"
              className="-mt-2 -mr-2 grid size-11 place-items-center rounded-full hover:bg-subtle"
            >
              <X size={20} aria-hidden />
            </RadixDialog.Close>
          </div>
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

/** Asks before something that people notice (cancelling an event, suspending an account). */
export function Confirm({
  open,
  onClose,
  title,
  text,
  action,
  pending,
  error,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  text: string;
  action: string;
  pending?: boolean;
  error?: string | null;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <p className="text-ink-2">{text}</p>
      <Problem text={error} />
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>
          Voltar
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={pending}>
          {action}
        </Button>
      </div>
    </Dialog>
  );
}

export function Problem({ text }: { text?: string | null }) {
  return text ? (
    <p role="alert" className="mt-4 rounded-xl bg-danger-subtle px-4 py-3 text-sm text-danger">
      {text}
    </p>
  ) : null;
}

export function PageTitle({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-title text-3xl font-semibold">{title}</h1>
        {text ? <p className="mt-1 text-ink-2">{text}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function Sdg({ n, withName }: { n: number; withName?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <img src={sdgIcon(n)} alt={withName ? '' : `ODS ${n}`} className="size-7 rounded" />
      {withName ? `${n}. ${SDGS[n]}` : null}
    </span>
  );
}
