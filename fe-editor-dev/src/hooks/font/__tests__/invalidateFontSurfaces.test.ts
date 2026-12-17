import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { invalidateFontSurfaces } from '@/hooks/font/invalidateFontSurfaces';

const isStale = (client: QueryClient, key: unknown[]) =>
  client.getQueryState(key)?.isInvalidated ?? false;

describe('invalidateFontSurfaces', () => {
  it('refreshes font, collection and library reads only', () => {
    const client = new QueryClient();
    const touched = [
      ['fonts', 'list'],
      ['fonts', 'detail', '3', '7', '90'],
      ['collections', 'detail', '3', '7'],
      ['libraries', 'detail', '3'],
    ];
    const untouched = [
      ['cliparts', 'list'],
      ['tags', 'list'],
    ];
    for (const key of [...touched, ...untouched]) client.setQueryData(key, { seeded: true });

    invalidateFontSurfaces(client);

    for (const key of touched) expect(isStale(client, key)).toBe(true);
    for (const key of untouched) expect(isStale(client, key)).toBe(false);
  });
});
