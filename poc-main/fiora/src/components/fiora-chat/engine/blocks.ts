import type { TurnResult } from './types';

export type ResultBlockKey =
  | 'plan'
  | 'callout'
  | 'commands'
  | 'question'
  | 'actions'
  | 'responseActions';

const ORDER: ResultBlockKey[] = [
  'plan',
  'callout',
  'commands',
  'question',
  'actions',
  'responseActions',
];

/** Blocks that follow the streamed text, in reveal order (40 ms apart). */
export function resultBlocks(result: TurnResult | undefined): ResultBlockKey[] {
  if (!result) return [];
  return ORDER.filter((key) => {
    const value = result[key];
    return Array.isArray(value) ? value.length > 0 : Boolean(value);
  });
}
