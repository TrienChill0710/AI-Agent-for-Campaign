import type { QueryClient } from '@tanstack/react-query';
import { MOVE_BATCH_LIMIT } from '@/lib/services/assetMove.service';

export const MOVE_FAILED = 'Move failed. Please try again.';

/** US-13D EC-12b: the API answers 404 when the destination was deleted elsewhere. */
export const isDestinationGone = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  (error as { statusCode?: number }).statusCode === 404;

/** Reloads every list a Move popover reads its destinations from. */
export const refreshMoveDestinations = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({
    predicate: ({ queryKey: [head] }) =>
      head === 'libraries' ||
      head === 'collections' ||
      /^(library|collection)Controller/.test((head as { _id?: string } | undefined)?._id ?? ''),
  });

export const destinationGoneMessage = (noun: 'library' | 'collection') =>
  `Destination no longer exists. Please choose another ${noun}.`;

export const MOVE_TOO_MANY = `A move takes at most ${MOVE_BATCH_LIMIT} items at a time.`;

/** The API rejects duplicates, so the selection is narrowed before it is sent. */
export const uniqueIds = (ids: Array<number | string>): number[] => [...new Set(ids.map(Number))];

export const isWithinMoveLimit = (ids: Array<number | string>) =>
  uniqueIds(ids).length <= MOVE_BATCH_LIMIT;
