import { act, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DimmedAncestorContext } from '@/components/artwork/editor/layers/shared/DimmedLayersContext';
import { useLayerHoverSync } from '@/hooks/artwork/editor/useLayerHoverSync';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { EMPTY_MARQUEE_HIT_LAYER_IDS } from '@/stores/artwork/artworkSnapshot';

afterEach(() => {
  act(() => {
    useArtworkEditorStore.getState().setHoveredLayerId(null);
    useArtworkEditorStore.getState().setMarqueeHitLayerIds(EMPTY_MARQUEE_HIT_LAYER_IDS);
  });
});

describe('useLayerHoverSync', () => {
  it('reports the layer hovered in the store as hovered', () => {
    const { result } = renderHook(() => useLayerHoverSync('layer-1'));
    expect(result.current.isHovered).toBe(false);

    act(() => useArtworkEditorStore.getState().setHoveredLayerId('layer-1'));

    expect(result.current.isHovered).toBe(true);
  });

  // Issue #646: layers under a marquee being dragged show the hover border.
  it('reports a layer under the marquee as hovered until the marquee clears', () => {
    const { result } = renderHook(() => useLayerHoverSync('layer-1'));

    act(() =>
      useArtworkEditorStore.getState().setMarqueeHitLayerIds(new Set(['layer-1', 'layer-2'])),
    );
    expect(result.current.isHovered).toBe(true);

    act(() => useArtworkEditorStore.getState().setMarqueeHitLayerIds(EMPTY_MARQUEE_HIT_LAYER_IDS));
    expect(result.current.isHovered).toBe(false);
  });

  it('does not report a layer outside the marquee as hovered', () => {
    const { result } = renderHook(() => useLayerHoverSync('layer-3'));

    act(() => useArtworkEditorStore.getState().setMarqueeHitLayerIds(new Set(['layer-1'])));

    expect(result.current.isHovered).toBe(false);
  });

  it('shows no hover on a child of a dimmed object, and reads the dim only while hovered', () => {
    let isObjectDimmed = true;
    const readIsDimmed = vi.fn(() => isObjectDimmed);
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(DimmedAncestorContext.Provider, { value: readIsDimmed }, children);
    const { result } = renderHook(() => useLayerHoverSync('child'), { wrapper });
    expect(readIsDimmed).not.toHaveBeenCalled();

    act(() => useArtworkEditorStore.getState().setHoveredLayerId('child'));
    expect(result.current.isHovered).toBe(false);

    isObjectDimmed = false;
    act(() => useArtworkEditorStore.getState().setHoveredLayerId(null));
    act(() => useArtworkEditorStore.getState().setHoveredLayerId('child'));
    expect(result.current.isHovered).toBe(true);
  });
});
