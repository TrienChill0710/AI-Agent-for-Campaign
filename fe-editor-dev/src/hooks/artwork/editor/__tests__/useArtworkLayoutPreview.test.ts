import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkLayoutPreview } from '@/hooks/artwork/editor/useArtworkLayoutPreview';
import type { LayoutSnapshot } from '@/lib/artwork/objectThumbnail';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { computeAdjacentPosition, useArtworkEditorStore } from '@/stores/artworkEditorStore';

const captureLayoutSnapshot = vi.fn();
const getCachedLayoutSnapshot = vi.fn();
vi.mock('@/lib/artwork/objectThumbnail', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/artwork/objectThumbnail')>()),
  captureLayoutSnapshot: (...args: unknown[]) => captureLayoutSnapshot(...args),
  getCachedLayoutSnapshot: (...args: unknown[]) => getCachedLayoutSnapshot(...args),
}));

function snapshot(): LayoutSnapshot {
  return { background: null, layers: document.createElement('canvas') };
}

const source = layout({ id: 'layout-1', name: 'Layout #1' });
const neighbour = layout({
  id: 'layout-2',
  name: 'Layout #4',
  ...computeAdjacentPosition(source, 'right'),
});

function setup(layoutItems = [source]) {
  useArtworkEditorStore.getState().hydrate({
    layoutItems,
    activeLayoutId: source.id,
    selectedLayoutIds: [source.id],
  });
  return renderHook(() => useArtworkLayoutPreview(layoutItems));
}

const flushFrame = () => act(() => vi.advanceTimersToNextFrame());

beforeEach(() => {
  vi.useFakeTimers();
  captureLayoutSnapshot.mockReset();
  getCachedLayoutSnapshot.mockReset().mockReturnValue(null);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useArtworkLayoutPreview', () => {
  it('previews the adjacent rect and the upcoming layout name before any capture', () => {
    const { result } = setup([source, neighbour]);

    act(() => result.current.previewLayout(source, 'bottom'));

    expect(result.current.layoutPreview).toEqual({
      direction: 'bottom',
      rect: computeAdjacentPosition(source, 'bottom'),
      title: 'Layout #5',
      snapshot: null,
    });
    expect(captureLayoutSnapshot).not.toHaveBeenCalled();
  });

  it('captures the source layout on the next frame and attaches the snapshot', () => {
    const captured = snapshot();
    captureLayoutSnapshot.mockReturnValue(captured);
    const { result } = setup();

    act(() => result.current.previewLayout(source, 'right'));
    flushFrame();

    expect(captureLayoutSnapshot).toHaveBeenCalledWith(source.id, source);
    expect(result.current.layoutPreview?.snapshot).toBe(captured);
    expect(result.current.layoutPreview?.direction).toBe('right');
  });

  it('reuses the cached snapshot without capturing again', () => {
    const cached = snapshot();
    getCachedLayoutSnapshot.mockReturnValue(cached);
    const { result } = setup();
    useArtworkEditorStore.setState({ camera: { x: 0, y: 0, zoom: 0.5 } });

    act(() => result.current.previewLayout(source, 'right'));
    flushFrame();

    expect(getCachedLayoutSnapshot).toHaveBeenCalledWith(source, 0.5);
    expect(result.current.layoutPreview?.snapshot).toBe(cached);
    expect(captureLayoutSnapshot).not.toHaveBeenCalled();
  });

  it('shows no preview for a direction blocked by another layout', () => {
    const { result } = setup([source, neighbour]);

    act(() => result.current.previewLayout(source, 'top'));
    act(() => result.current.previewLayout(source, 'right'));
    flushFrame();

    expect(result.current.layoutPreview).toBeNull();
    expect(captureLayoutSnapshot).not.toHaveBeenCalled();
  });

  it('cancels the pending capture when the preview is cleared', () => {
    captureLayoutSnapshot.mockReturnValue(snapshot());
    const { result } = setup();

    act(() => result.current.previewLayout(source, 'right'));
    act(() => result.current.clearLayoutPreview());
    flushFrame();

    expect(result.current.layoutPreview).toBeNull();
    expect(captureLayoutSnapshot).not.toHaveBeenCalled();
  });

  it('captures once when the pointer moves to another edge within a frame', () => {
    captureLayoutSnapshot.mockReturnValue(snapshot());
    const { result } = setup();

    act(() => result.current.previewLayout(source, 'right'));
    act(() => result.current.previewLayout(source, 'left'));
    flushFrame();

    expect(captureLayoutSnapshot).toHaveBeenCalledTimes(1);
    expect(result.current.layoutPreview?.direction).toBe('left');
    expect(result.current.layoutPreview?.snapshot).not.toBeNull();
  });

  it('keeps the preview without a snapshot when the capture fails', () => {
    captureLayoutSnapshot.mockReturnValue(null);
    const { result } = setup();

    act(() => result.current.previewLayout(source, 'right'));
    flushFrame();

    expect(result.current.layoutPreview).toMatchObject({ direction: 'right', snapshot: null });
  });

  it('cancels the pending capture on unmount', () => {
    const { result, unmount } = setup();

    act(() => result.current.previewLayout(source, 'right'));
    unmount();
    vi.advanceTimersToNextFrame();

    expect(captureLayoutSnapshot).not.toHaveBeenCalled();
  });
});
