import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { invalidateClipartSurfaces } from '@/hooks/clipart/invalidateClipartSurfaces';

const isStale = (client: QueryClient, key: unknown[]) =>
  client.getQueryState(key)?.isInvalidated ?? false;

describe('invalidateClipartSurfaces', () => {
  it('refreshes clipart, collection and library reads from both layers only', () => {
    const client = new QueryClient();
    const touched = [
      ['cliparts', 'list'],
      ['collections', 'detail', '3', '7'],
      ['libraries', 'detail', '3'],
      [{ _id: 'clipartControllerFindOne' }],
      [{ _id: 'clipartControllerFindAll' }],
      [{ _id: 'collectionControllerFindOne' }],
      [{ _id: 'libraryControllerFindOne' }],
    ];
    const untouched = [['tags', 'list'], [{ _id: 'mockupControllerFindAll' }]];
    for (const key of [...touched, ...untouched]) client.setQueryData(key, { seeded: true });

    invalidateClipartSurfaces(client);

    for (const key of touched) expect(isStale(client, key)).toBe(true);
    for (const key of untouched) expect(isStale(client, key)).toBe(false);
  });
});
