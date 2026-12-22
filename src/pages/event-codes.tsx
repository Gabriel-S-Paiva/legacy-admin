import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Copy, Download, Nfc, Printer } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';

import { api, data, messageOf } from '@/lib/api';
import { formatDateTime, formatLong } from '@/lib/format';
import { canWriteTags, tagBytes, TAGS, writeTag } from '@/lib/nfc';
import { Button, Card, PageTitle, Problem } from '@/ui/kit';

type TagState = 'idle' | 'waiting' | 'done' | 'failed';

/** The presence code of an event as QR, typed code and NFC tag: all hold the same signed link. */
export function EventCodesPage() {
  const { id = '' } = useParams();
  const event = useQuery({
    queryKey: ['event', id],
    queryFn: async () =>
      data(await api.community.GET('/events/{id}', { params: { path: { id } } })),
  });
  const code = useQuery({
    queryKey: ['event', id, 'qr'],
    queryFn: async () =>
      data(await api.community.GET('/events/{id}/qr', { params: { path: { id } } })),
  });
  const [image, setImage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [tag, setTag] = useState<TagState>('idle');
  const abort = useRef<AbortController | null>(null);
  const url = code.data?.url;

  useEffect(() => {
    if (!url) return;
    let live = true;
    void QRCode.toDataURL(url, { errorCorrectionLevel: 'M', margin: 4, width: 1024 }).then(
      (src) => live && setImage(src),
    );
    return () => {
      live = false;
    };
  }, [url]);
  useEffect(() => () => abort.current?.abort(), []);

  const e = event.data;
  const c = code.data;
  const failed = event.error ?? code.error;
  const write = async () => {
    if (!url) return;
    abort.current?.abort();
    abort.current = new AbortController();
    setTag('waiting');
    try {
      await writeTag(url, abort.current.signal);
      setTag('done');
    } catch {
      setTag('failed');
    }
  };
  const fits = url ? TAGS.find((x) => x.bytes >= tagBytes(url)) : undefined;

  return (
    <>
      <Link
        to="/eventos"
        className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand"
      >
        <ArrowLeft size={18} aria-hidden /> Eventos
      </Link>
      <PageTitle title="Código de presença" text={e?.title} />
      <Problem text={failed ? messageOf(failed) : null} />
      {e && c ? (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
          <article className="print-sheet flex flex-col items-center gap-4 rounded-3xl border border-line bg-white p-8 text-center text-[#0f182b]">
            <p className="text-sm font-semibold tracking-widest text-[#11753f] uppercase">
              Confirma a tua presença
            </p>
            <h2 className="font-title text-3xl font-semibold">{e.title}</h2>
            <p>
              {formatLong(e.startsAt)} · {e.place}
            </p>
            {image ? (
              <img
                src={image}
                alt={`Código QR de presença em ${e.title}`}
                className="w-full max-w-80"
              />
            ) : null}
            <p>Abre o Legacy, toca em Ações e em «Ler código QR». Se o código não ler, escreve:</p>
            <p
              className="font-mono text-4xl font-semibold tracking-widest"
              data-testid="typed-code"
            >
              {c.code}
            </p>
            <p className="text-sm">
              Válido de {formatDateTime(c.validFrom)} a {formatDateTime(c.validUntil)}
            </p>
          </article>
          <div className="flex flex-col gap-4">
            <Card title="Código QR">
              <div className="flex flex-col gap-3">
                <Button onClick={() => window.print()}>
                  <Printer size={18} aria-hidden /> Imprimir em A4
                </Button>
                {image ? (
                  <a
                    href={image}
                    download={`presenca-${e.id}.png`}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-strong px-5 text-sm font-semibold hover:bg-subtle"
                  >
                    <Download size={18} aria-hidden /> Descarregar PNG
                  </a>
                ) : null}
              </div>
            </Card>
            <Card
              title="Etiqueta NFC"
              text={`Usa etiquetas ${fits?.name ?? 'NTAG216'} ou maiores: a ligação ocupa ${tagBytes(c.url)} bytes.`}
            >
              <div className="flex flex-col gap-3">
                {canWriteTags() ? (
                  <Button onClick={() => void write()} disabled={tag === 'waiting'}>
                    <Nfc size={18} aria-hidden />{' '}
                    {tag === 'waiting' ? 'Aproxima a etiqueta…' : 'Escrever etiqueta'}
                  </Button>
                ) : (
                  <p className="text-sm text-ink-2">
                    Para escrever daqui, abre esta página no Chrome de um telemóvel Android. Noutro
                    caso, copia a ligação e escreve-a como URL com uma app de NFC.
                  </p>
                )}
                <Button
                  variant="secondary"
                  onClick={() =>
                    void navigator.clipboard.writeText(c.url).then(
                      () => setCopied(true),
                      () => setCopied(false),
                    )
                  }
                >
                  <Copy size={18} aria-hidden /> {copied ? 'Ligação copiada' : 'Copiar ligação'}
                </Button>
                <p role="status" className="text-sm text-ink-2">
                  {tag === 'done'
                    ? 'Etiqueta escrita. Experimenta-a com o telemóvel antes do evento.'
                    : tag === 'failed'
                      ? 'Não foi possível escrever. Confirma que o NFC está ligado e aproxima de novo.'
                      : ''}
                </p>
              </div>
            </Card>
            <Card title="Bom saber">
              <ul className="list-disc space-y-2 pl-4 text-sm text-ink-2">
                <li>
                  O QR, o código escrito e a etiqueta valem o mesmo e só funcionam no horário
                  indicado.
                </li>
                <li>
                  Durante esse horário, quem tiver uma fotografia do código também o pode usar.
                  Mostra-o só no local.
                </li>
                <li>Se mudares as datas do evento, imprime e escreve tudo de novo.</li>
              </ul>
            </Card>
          </div>
        </div>
      ) : null}
    </>
  );
}
