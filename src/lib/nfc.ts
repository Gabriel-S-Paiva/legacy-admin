/** Web NFC, only in Chrome for Android on a secure page (HTTPS or localhost). */
interface NdefWriter {
  write(
    message: { records: { recordType: string; data: string }[] },
    options?: { signal?: AbortSignal },
  ): Promise<void>;
}
declare global {
  interface Window {
    NDEFReader?: new () => NdefWriter;
  }
}

export const canWriteTags = () => typeof window !== 'undefined' && 'NDEFReader' in window;

/** Writes the presence link as one URL record: the phone that reads it opens the app. */
export async function writeTag(url: string, signal?: AbortSignal): Promise<void> {
  if (!window.NDEFReader) throw new Error('NFC_UNAVAILABLE');
  await new window.NDEFReader().write({ records: [{ recordType: 'url', data: url }] }, { signal });
}

/** Bytes of the tag memory the link takes: NDEF record, message wrapper and terminator. */
export function tagBytes(url: string): number {
  const payload = new TextEncoder().encode(url).length + 1;
  return payload + (payload > 255 ? 7 : 4) + (payload > 250 ? 5 : 3);
}
/** Usable memory of the common tags. */
export const TAGS = [
  { name: 'NTAG213', bytes: 144 },
  { name: 'NTAG215', bytes: 504 },
  { name: 'NTAG216', bytes: 888 },
];
