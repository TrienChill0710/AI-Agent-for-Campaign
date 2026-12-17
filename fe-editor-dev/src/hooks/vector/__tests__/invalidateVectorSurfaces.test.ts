import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { invalidateVectorSurfaces } from '@/hooks/vector/invalidateVectorSurfaces';

const isStale = (client: QueryClient, key: unknown[]) =>
  client.getQueryState(key)?.isInvalidated ?? false;

describe('invalidateVectorSurfaces', () => {
  it('refreshes vector, collection and library reads only', () => {
    const client = new QueryClient();
    const touched = [
      ['vectors', 'list'],
      ['vectors', 'detail', '3', '7', '90'],
      ['collections', 'detail', '3', '7'],
      ['libraries', 'detail', '3'],
    ];
    const untouched = [
      ['cliparts', 'list'],
      ['tags', 'list'],
    ];
    for (const key of [...touched, ...untouched]) client.setQueryData(key, { seeded: true });

    invalidateVectorSurfaces(client);

    for (const key of touched) expect(isStale(client, key)).toBe(true);
    for (const key of untouched) expect(isStale(client, key)).toBe(false);
  });
});
