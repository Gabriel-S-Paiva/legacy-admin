import type { components as Activities } from './schema/atividades';
import type { components as Community } from './schema/comunidade';
import type { components as Users } from './schema/utilizadores';

export type Activity = Activities['schemas']['Activity'];
export type LetterFragment = Activities['schemas']['LetterFragment'];
export type AdminEvent = Community['schemas']['AdminEvent'];
export type EventInput = Community['schemas']['EventInput'];
export type Group = Community['schemas']['Group'];
export type Challenge = Community['schemas']['Challenge'];
export type Report = Community['schemas']['AdminReport'];
export type User = Users['schemas']['User'];
