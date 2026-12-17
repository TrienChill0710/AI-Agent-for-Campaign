import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearRuntimePluginBundleCache,
  fetchRuntimePluginBundle,
  loadedRuntimePluginBundle,
  releaseOf,
  runtimePluginApi,
  withTimeout,
} from '../source';
import { badgeFiles, fixtureFetch, sampleEntry } from './samplePlugins';

const sdk = vi.hoisted(() => ({ listPlugins: vi.fn(), resolvePins: vi.fn() }));
vi.mock('@/lib/api/sdk.gen', () => ({
  RuntimePlugins: {
    runtimePluginsControllerListPlugins: sdk.listPlugins,
    runtimePluginsControllerResolvePins: sdk.resolvePins,
  },
}));

describe('releaseOf', () => {
  it('reads a registry entry: its manifest checked by core, bundle and icon URLs', () => {
    const entry = { ...sampleEntry('acme.badge', '1.1.0'), iconUrl: 'https://cdn.test/icon.svg' };
    expect(releaseOf(entry)).toEqual({
      manifest: badgeFiles('1.1.0').manifest,
      bundleUrl: entry.bundleUrl,
      iconUrl: 'https://cdn.test/icon.svg',
    });
  });

  it('rejects an entry whose manifest does not check', () => {
    const entry = { ...sampleEntry('acme.badge', '1.1.0'), manifest: { id: 'acme.badge' } };
    expect(() => releaseOf(entry)).toThrow(/invalid manifest/);
  });

  it('rejects an entry whose manifest is another version or bundle', () => {
    const entry = sampleEntry('acme.badge', '1.1.0');
    expect(() => releaseOf({ ...entry, version: '1.0.0' })).toThrow(/acme\.badge@1\.1\.0/);
    expect(() => releaseOf({ ...entry, sha256: 'a'.repeat(64) })).toThrow();
  });
});

describe('fetchRuntimePluginBundle', () => {
  beforeEach(() => clearRuntimePluginBundleCache());

  const release = () => releaseOf(sampleEntry('acme.badge', '1.1.0'));

  it('returns the bundle the manifest pins and fetches it once per sha256', async () => {
    const { fetcher, requests } = fixtureFetch();
    const { code } = badgeFiles('1.1.0');
    await expect(fetchRuntimePluginBundle(release(), { fetcher })).resolves.toBe(code);
    await expect(fetchRuntimePluginBundle(release(), { fetcher })).resolves.toBe(code);
    expect(requests.filter((url) => url.endsWith('plugin.js'))).toHaveLength(1);
    // What the bake worker is sent: the bundle already loaded.
    await expect(loadedRuntimePluginBundle(release().manifest)).resolves.toBe(code);
  });

  it('rejects a bundle whose hash is not the pinned one, and does not keep it', async () => {
    let calls = 0;
    const fetcher = (async () => {
      calls += 1;
      return new Response('var plugin = {};');
    }) as typeof fetch;
    await expect(fetchRuntimePluginBundle(release(), { fetcher })).rejects.toThrow(/SHA-256/i);
    await expect(fetchRuntimePluginBundle(release(), { fetcher })).rejects.toThrow(/SHA-256/i);
    expect(calls).toBe(2);
    await expect(loadedRuntimePluginBundle(release().manifest)).rejects.toThrow(/not loaded/);
  });

  it('gives up on a bundle that does not answer, and tries again next time', async () => {
    const hanging = (async (_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      })) as typeof fetch;
    await expect(
      fetchRuntimePluginBundle(release(), { fetcher: hanging, timeoutMs: 20 }),
    ).rejects.toThrow(/did not answer/);
    const { fetcher } = fixtureFetch();
    await expect(fetchRuntimePluginBundle(release(), { fetcher })).resolves.toBe(
      badgeFiles('1.1.0').code,
    );
  });
});

describe('withTimeout', () => {
  it('rejects once the time is up', async () => {
    await expect(withTimeout(new Promise(() => {}), 'GET /plugins', 20)).rejects.toThrow(
      /GET \/plugins: no answer/,
    );
  });

  it('passes the answer through in time', async () => {
    await expect(withTimeout(Promise.resolve(1), 'x', 1000)).resolves.toBe(1);
  });
});

describe('runtimePluginApi', () => {
  beforeEach(() => {
    sdk.listPlugins.mockReset();
    sdk.resolvePins.mockReset();
  });

  it("reads every page of the shop's plugins", async () => {
    const page = (data: unknown[], nextPage?: number) => ({
      data: { data: { data, pagination: { nextPage } } },
    });
    const a = sampleEntry('acme.badge', '1.1.0');
    const b = sampleEntry('acme.photo-frame', '1.0.0');
    sdk.listPlugins.mockResolvedValueOnce(page([a], 2)).mockResolvedValueOnce(page([b]));
    await expect(runtimePluginApi.listPlugins()).resolves.toEqual([a, b]);
    expect(sdk.listPlugins).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ query: { page: 2, limit: 100 }, throwOnError: true }),
    );
  });

  it('resolves pins 200 at a time', async () => {
    const pins = Array.from({ length: 250 }, (_, i) => ({
      id: 'acme.badge',
      version: `1.0.${i}`,
      sha256: 'a'.repeat(64),
    }));
    sdk.resolvePins.mockImplementation(async ({ body }: { body: { pins: unknown[] } }) => ({
      data: { data: { versions: [], missing: body.pins } },
    }));
    const { missing } = await runtimePluginApi.resolvePins(pins);
    expect(sdk.resolvePins).toHaveBeenCalledTimes(2);
    expect(sdk.resolvePins.mock.calls[0]?.[0].body.pins).toHaveLength(200);
    expect(missing).toHaveLength(250);
  });
});
