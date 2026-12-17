import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearRuntimeAssetUrls,
  rememberArtworkAssetUrl,
} from '@/lib/artwork/runtimePlugins/assetUrls';
import { useRuntimeLayerContent } from '../useRuntimeLayerContent';

const load = vi.hoisted(() => vi.fn());
const keyOf = vi.hoisted(() => vi.fn((layer: { props: unknown }) => JSON.stringify(layer.props)));
vi.mock('@/lib/artwork/runtimePlugins/content', () => ({
  loadRuntimeLayerContent: load,
  peekRuntimeLayerContent: () => null,
  runtimeContentKey: keyOf,
}));

const layer = { id: 'l1', props: { logo: 12 } } as never;
const content = { placed: {}, assets: new Map() };

describe('useRuntimeLayerContent', () => {
  beforeEach(() => {
    clearRuntimeAssetUrls();
    vi.stubEnv('NEXT_PUBLIC_IMAGE_DOMAINS', 'https://s3.test');
    load.mockReset();
    keyOf.mockClear();
  });

  it("does not rebuild the bake key when only the layer's position changes", async () => {
    load.mockResolvedValue({ status: 'ready', content, complete: true });
    const base = { id: 'l1', plugin: { id: 'p' }, props: { logo: 1 }, width: 10, height: 10 };
    let current = { ...base, xCoordinate: 0 };
    const { rerender } = renderHook(() => useRuntimeLayerContent(current as never));
    current = { ...base, xCoordinate: 50 };
    rerender();
    current = { ...base, xCoordinate: 90 };
    rerender();
    expect(keyOf).toHaveBeenCalledTimes(1);
  });

  it('bakes an incomplete layer again once the editor learns a new file URL', async () => {
    load
      .mockResolvedValueOnce({ status: 'ready', content, complete: false })
      .mockResolvedValueOnce({ status: 'ready', content, complete: true });
    const { result } = renderHook(() => useRuntimeLayerContent(layer));
    await waitFor(() => expect(result.current).toMatchObject({ complete: false }));

    act(() => rememberArtworkAssetUrl(12, 'https://s3.test/media/12.png'));
    await waitFor(() => expect(result.current).toMatchObject({ complete: true }), {
      timeout: 2000,
    });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('does not bake again for URLs learnt before the bake started', async () => {
    act(() => rememberArtworkAssetUrl(30, 'https://s3.test/media/30.png'));
    load.mockResolvedValue({ status: 'ready', content, complete: false });
    const { result } = renderHook(() => useRuntimeLayerContent(layer));
    await waitFor(() => expect(result.current).toMatchObject({ complete: false }));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('stops trying after a few rounds when the layer can never be complete', async () => {
    load.mockResolvedValue({ status: 'ready', content, complete: false });
    const { result } = renderHook(() => useRuntimeLayerContent(layer));
    await waitFor(() => expect(result.current).toMatchObject({ complete: false }));
    for (let id = 40; id < 46; id++) {
      act(() => rememberArtworkAssetUrl(id, `https://s3.test/media/${id}.png`));
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    expect(load).toHaveBeenCalledTimes(4);
  });

  it('leaves a complete layer alone when new URLs arrive', async () => {
    load.mockResolvedValue({ status: 'ready', content, complete: true });
    const { result } = renderHook(() => useRuntimeLayerContent(layer));
    await waitFor(() => expect(result.current).toMatchObject({ complete: true }));
    act(() => rememberArtworkAssetUrl(13, 'https://s3.test/media/13.png'));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(load).toHaveBeenCalledTimes(1);
  });
});
