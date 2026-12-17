import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

vi.mock('@/components/artwork/editor/layers/text/artworkTextWarpHelpers', () => ({
  clampTextBoxToBoard: (x: number, y: number) => ({ x, y }),
}));

/** "Default text" measured 6 px wide per px of font size. */
const WIDTH_PER_PX = 6;
const layoutText = vi.hoisted(() => vi.fn());
vi.mock('@/lib/artwork/textEngine/fonts/fontEngine', () => ({ fontEngine: { layoutText } }));

const measured = async ({ fontSize }: { fontSize: number }) => ({
  glyphs: [],
  lines: [{ start: 0, end: 12, width: fontSize * WIDTH_PER_PX }],
  bounds: { x: 0, y: 0, width: fontSize * WIDTH_PER_PX, height: fontSize },
  metrics: { ascent: fontSize, descent: 0, lineHeightPx: fontSize },
});

const { useArtworkTextPlacement } = await import('@/hooks/artwork/editor/useArtworkTextPlacement');
const { resetDefaultTextMeasure } = await import('@/lib/artwork/textInsertion');

function layout(overrides: Partial<ArtworkLayoutItem> & { id: string }): ArtworkLayoutItem {
  return {
    name: overrides.id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    ...overrides,
  };
}

const store = () => useArtworkEditorStore.getState();
const boardLayers = (layoutId: string) => {
  const item = store().layoutItems.find((l) => l.id === layoutId);
  return (item?.layers ?? []) as Array<{
    id: string;
    xCoordinate: number;
    yCoordinate: number;
    width: number;
    height: number;
    font: { size: number };
  }>;
};

const viewportSize = { width: 800, height: 600 };

beforeEach(() => {
  resetDefaultTextMeasure();
  layoutText.mockReset();
  // The font is still loading: core's box is used until the measure lands.
  layoutText.mockReturnValue(new Promise(() => {}));
  store().hydrate({
    layoutItems: [layout({ id: 'layout-1', name: 'Layout #1' })],
    activeLayoutId: 'layout-1',
    selectedLayoutIds: ['layout-1'],
  });
  act(() => store().setCamera({ x: 0, y: 0, zoom: 1 }));
});

describe('useArtworkTextPlacement — default text measure (#632)', () => {
  it('measures the default text when it mounts', () => {
    renderHook(() => useArtworkTextPlacement(viewportSize));

    expect(layoutText).toHaveBeenCalledWith(expect.objectContaining({ text: 'Default text' }));
  });

  it('places text in a box as wide as the text once measured', async () => {
    layoutText.mockImplementation(measured);
    const { result } = renderHook(() => useArtworkTextPlacement(viewportSize));
    await act(async () => {});

    act(() => {
      result.current.placeText('layout-1', 250, 250);
    });

    const layer = boardLayers('layout-1')[0];
    expect(layer.font.size).toBe(13); // same font as core's 160px box
    expect(layer.width).toBe(78); // 13 × 6
    expect(layer.xCoordinate).toBe(211); // 250 − 78 / 2: still centred on the click
  });
});

describe('useArtworkTextPlacement — placeText', () => {
  it('centers a viewport-sized plain text box on the clicked point', () => {
    const { result } = renderHook(() => useArtworkTextPlacement(viewportSize));
    act(() => result.current.beginTextPlacement());
    expect(result.current.isPlacingText).toBe(true);

    let layerId: string | null = null;
    act(() => {
      layerId = result.current.placeText('layout-1', 250, 250);
    });

    const layer = boardLayers('layout-1')[0];
    expect(layerId).toBe(layer.id);
    expect(layer.width).toBe(160); // 25% of 600 clamps to the 160px floor at zoom 1
    expect(layer.height).toBe(13); // round(160 * 12 / 143)
    expect(layer.font.size).toBe(13);
    expect(layer.xCoordinate).toBe(170); // 250 - 160 / 2
    expect(layer.yCoordinate).toBe(243); // round(250 - 13.42 / 2)
    expect(result.current.isPlacingText).toBe(false);
  });

  it('returns null and keeps placing when the layout does not exist', () => {
    const { result } = renderHook(() => useArtworkTextPlacement(viewportSize));
    act(() => result.current.beginTextPlacement());

    let layerId: string | null = 'unset';
    act(() => {
      layerId = result.current.placeText('missing', 10, 10);
    });

    expect(layerId).toBeNull();
    expect(boardLayers('layout-1')).toHaveLength(0);
    expect(result.current.isPlacingText).toBe(true);
  });
});
