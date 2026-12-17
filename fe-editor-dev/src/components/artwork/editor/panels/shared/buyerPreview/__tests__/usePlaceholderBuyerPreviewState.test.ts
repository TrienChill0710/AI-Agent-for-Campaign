import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { usePlaceholderBuyerPreviewState } from '../usePlaceholderBuyerPreviewState';

const usePhotoEffectsPreview = vi.hoisted(() => vi.fn());

vi.mock('../usePhotoEffectsPreview', () => ({ usePhotoEffectsPreview }));
vi.mock('../useDynamicBuyerPreviewState', () => ({
  useVectorColorPreview: () => ({
    enabled: false,
    colors: [],
    pickedColor: null,
    setPickedColor: vi.fn(),
    applyColor: <T>(target: T) => target,
  }),
}));
vi.mock('@/components/system/Toast/Toast', () => ({ default: { danger: vi.fn() } }));

const PLACEHOLDER_ON = {
  placeholder: true,
  allowUpload: true,
  applyEffects: true,
  photoEffects: ['watercolor', 'pencil_drawing'],
  applyTools: true,
  photoTool: 'remove_background',
};

function image(config: Record<string, unknown>): ArtworkImageLayer {
  return {
    ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 1 }),
    id: 'img',
    config,
  };
}

function layoutWith(
  layer: ArtworkLayoutItem['layers'] extends (infer L)[] | undefined ? L : never,
) {
  return {
    id: 'board-1',
    name: 'Board',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers: [layer],
  } as ArtworkLayoutItem;
}

const photoArgs = () => usePhotoEffectsPreview.mock.lastCall?.slice(1);

beforeEach(() => {
  usePhotoEffectsPreview.mockReset().mockReturnValue({
    processed: null,
    canRefresh: false,
    isPending: false,
    refresh: vi.fn(),
  });
});

describe('usePlaceholderBuyerPreviewState — effects and tools follow the Personalize toggle', () => {
  it('applies the configured effect and tool while the toggle is on', () => {
    const layer = image(PLACEHOLDER_ON);
    const { result } = renderHook(() => usePlaceholderBuyerPreviewState(layoutWith(layer), layer));

    expect(result.current.allowUpload).toBe(true);
    expect(result.current.showEffects).toBe(true);
    expect(result.current.activeEffectId).toBe('watercolor');
    expect(photoArgs()).toEqual(['watercolor', 'remove_background']);
  });

  it('blocks uploads, hides effects and drops the tool while the toggle is off, keeping the config', async () => {
    const layer = image({ ...PLACEHOLDER_ON, allowUpload: false });
    const { result } = renderHook(() => usePlaceholderBuyerPreviewState(layoutWith(layer), layer));

    await act(() => result.current.handleFile(new File(['x'], 'photo.png', { type: 'image/png' })));

    expect(result.current.allowUpload).toBe(false);
    expect(result.current.uploadedSrc).toBeNull();
    expect(result.current.showEffects).toBe(false);
    expect(photoArgs()).toEqual([null, null]);
    expect(layer.config).toMatchObject({ photoEffects: ['watercolor', 'pencil_drawing'] });
  });

  it('ignores effects when "Apply effects" is off but keeps the tool', () => {
    const layer = image({ ...PLACEHOLDER_ON, applyEffects: false });
    const { result } = renderHook(() => usePlaceholderBuyerPreviewState(layoutWith(layer), layer));

    expect(result.current.showEffects).toBe(false);
    expect(photoArgs()).toEqual([null, 'remove_background']);
  });

  it('ignores the tool when "Apply tools" is off but keeps the effects', () => {
    const layer = image({ ...PLACEHOLDER_ON, applyTools: false });
    const { result } = renderHook(() => usePlaceholderBuyerPreviewState(layoutWith(layer), layer));

    expect(result.current.showEffects).toBe(true);
    expect(photoArgs()).toEqual(['watercolor', null]);
  });

  it('never applies photo effects to a vector placeholder', () => {
    const layer = createDefaultArtworkVectorLayer({
      id: 'vec',
      x: 0,
      y: 0,
      zCoordinate: 1,
      config: PLACEHOLDER_ON,
    });
    const { result } = renderHook(() => usePlaceholderBuyerPreviewState(layoutWith(layer), layer));

    expect(result.current.isVector).toBe(true);
    expect(result.current.showEffects).toBe(false);
    expect(photoArgs()).toEqual([null, null]);
  });
});
