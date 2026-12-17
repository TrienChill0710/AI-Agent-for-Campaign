import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { invalidateColorSurfaces } from '@/hooks/color/invalidateColorSurfaces';

const isStale = (client: QueryClient, key: unknown[]) =>
  client.getQueryState(key)?.isInvalidated ?? false;

describe('invalidateColorSurfaces', () => {
  it('refreshes color, collection and library reads only', () => {
    const client = new QueryClient();
    const touched = [
      ['colors', 'list'],
      ['colors', 'detail', '3', '7', '90'],
      ['collections', 'detail', '3', '7'],
      ['libraries', 'detail', '3'],
    ];
    const untouched = [
      ['cliparts', 'list'],
      ['tags', 'list'],
    ];
    for (const key of [...touched, ...untouched]) client.setQueryData(key, { seeded: true });

    invalidateColorSurfaces(client);

    for (const key of touched) expect(isStale(client, key)).toBe(true);
    for (const key of untouched) expect(isStale(client, key)).toBe(false);
  });
});
