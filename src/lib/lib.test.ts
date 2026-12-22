import { expect, it, vi } from 'vitest';

import { eventSchema } from '@/pages/events';

import { formatNumber, fromField, periodWindow, toField } from './format';
import { canWriteTags, tagBytes, TAGS, writeTag } from './nfc';

const link = `legacy://check-in?token=v1.${'a'.repeat(102)}.${'b'.repeat(43)}`;

it('knows that the presence link needs more than an NTAG213', () => {
  const bytes = tagBytes(link);
  expect(TAGS.find((t) => t.bytes >= bytes)?.name).toBe('NTAG215');
});

it('writes the link as one URL record', async () => {
  expect(canWriteTags()).toBe(false);
  await expect(writeTag(link)).rejects.toThrow('NFC_UNAVAILABLE');
  const write = vi.fn().mockResolvedValue(undefined);
  window.NDEFReader = class {
    write = write;
  };
  await writeTag(link);
  expect(write.mock.calls[0][0]).toEqual({ records: [{ recordType: 'url', data: link }] });
  delete window.NDEFReader;
});

it('formats numbers and periods, and field dates round-trip', () => {
  expect(formatNumber(3214)).toBe('3\u00a0214');
  const now = new Date('2026-12-22T12:00:00Z');
  expect(periodWindow('month', now)).toEqual({ from: '2026-12-01', to: '2027-01-01' });
  expect(periodWindow('weeks', now)).toEqual({ from: '2026-11-25', to: '2026-12-23' });
  // Lisbon time, winter and summer, whatever the zone of the computer.
  expect(fromField('2026-12-22T10:30')).toBe('2026-12-22T10:30:00.000Z');
  expect(fromField('2026-07-01T10:30')).toBe('2026-07-01T09:30:00.000Z');
  expect(toField('2026-07-01T09:30:00.000Z')).toBe('2026-07-01T10:30');
});

it('checks the event form as the API does', () => {
  const event = {
    title: 'Limpeza',
    description: 'x',
    sdg: '14',
    place: 'Praia',
    organiserName: 'Junta',
    startsAt: '2026-12-22T10:00',
    endsAt: '2026-12-22T12:00',
    latitude: '41,18',
    longitude: '-8.69',
    groupId: '',
  };
  expect(eventSchema.parse(event)).toMatchObject({ sdg: 14, latitude: 41.18, groupId: null });
  const issues = (change: object) =>
    eventSchema.safeParse({ ...event, ...change }).error?.issues.map((i) => i.path[0]);
  expect(issues({ endsAt: '2026-12-22T09:00' })).toEqual(['endsAt']);
  expect(issues({ longitude: '' })).toEqual(['longitude']);
  expect(issues({ latitude: '95' })).toEqual(['latitude']);
});
