import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BUILTIN_LAYERS, createLayerSet } from '@makeit-pod/core/artwork/layers/layerSet';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { isUnknownKindLayer } from '@makeit-pod/core/artwork/model/layoutPredicates';
import {
  layerResponseToEditorLayer,
  objectLayersToCreateDto,
} from '@makeit-pod/core/artwork/serialization/artworkSerialization';
import type { LayerResponseDto } from '@makeit-pod/core/artwork/serialization/dto';
import TextPresetPanel from '@/components/artwork/editor/panels/presets/text/TextPresetPanel';
import {
  getTextEditChangeHandler,
  getTextEditStyle,
} from '@/components/artwork/editor/layers/text/artworkTextEditHelpers';
import { textWarpUI } from '@/components/artwork/editor/textWarpKinds';
import { editModelOf } from '@/components/artwork/editor/textWarps/editModel';
import { useArtworkTextInsertion } from '@/hooks/artwork/editor/useArtworkTextInsertion';
import { resizeTextLayerBox } from '@/lib/artwork/applyLayerBounds';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

// A warp plugin through the editor, end to end, with no editor code naming it: the Special
// Text menu adds it, it is typed into in a box, resized by its own plan, edited from its own
// panel section, saved and loaded back, and kept as is by an app without the plugin.

vi.mock('@/lib/artwork/layerSet', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsLayerSet')).layerSetModule(),
);
vi.mock('@/components/artwork/editor/textWarpKinds', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsUI')).textWarpKindsModule(),
);

const store = () => useArtworkEditorStore.getState();
const board: ArtworkLayoutItem = {
  id: 'board-1',
  name: 'Board',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 600,
  height: 400,
  zCoordinate: 1,
  hidden: false,
  locked: false,
  background: { ...DEFAULT_LAYOUT_BACKGROUND },
  layers: [],
};
const bulges = () =>
  ((store().layoutItems[0].layers ?? []) as ArtworkTextLayer[]).filter(
    (layer) => layer.warp?.type === 'acme.bulge',
  );

/** Adds a Bulge the way the Special Text button does. */
function addBulge(): ArtworkTextLayer {
  const { result } = renderHook(() =>
    useArtworkTextInsertion({
      resolveInsertTargetBoard: () => store().layoutItems[0] ?? null,
      cancelTextPlacement: () => {},
      beginTextPlacement: () => {},
      viewportSize: { width: 800, height: 600 },
    }),
  );
  render(
    <TextPresetPanel
      onClose={() => {}}
      onAddText={() => {}}
      onAddSpecialText={result.current.addSpecialText}
      onAddWaveText={result.current.addWavePresetText}
    />,
  );
  act(() => fireEvent.click(screen.getByRole('button', { name: 'Bulge' })));
  const [layer] = bulges();
  if (!layer) throw new Error('Bulge not added');
  return layer;
}

beforeEach(() => {
  document.body.innerHTML = '';
  store().hydrate({
    layoutItems: [board],
    activeLayoutId: 'board-1',
    selectedLayoutIds: ['board-1'],
  });
  act(() => store().setCamera({ x: 0, y: 0, zoom: 1 }));
});

describe('a warp plugin (acme.bulge) in the editor', () => {
  it('is added from the Special Text menu, selected', () => {
    const layer = addBulge();

    expect(layer.warp).toEqual({ type: 'acme.bulge', payload: { amount: 0.6 } });
    expect(store().selectedLayers).toEqual([{ id: layer.id, mode: 'text' }]);
  });

  it('is typed into in a visible box', () => {
    const layer = addBulge();

    expect(editModelOf(layer.warp.type)).toBe('box');
    expect(getTextEditStyle(layer, { x: 0, y: 0 }, null, board).color).not.toBe('transparent');
    expect(getTextEditChangeHandler('board-1', layer)).toBeUndefined();
  });

  it('is resized by its own plan: the font follows the box', () => {
    const layer = addBulge();

    resizeTextLayerBox(store(), 'board-1', layer, {
      width: layer.width * 2,
      height: layer.height * 2,
      rotation: 0,
    });

    expect(bulges()[0].font.size).toBeCloseTo(layer.font.size * 2);
  });

  it('is edited from its own panel section, with undo', () => {
    addBulge();
    store().commitCanvas();
    const BulgeSection = textWarpUI['acme.bulge']?.EffectSection;
    if (!BulgeSection) throw new Error('Bulge has no section');

    render(<BulgeSection />);
    const slider = screen.getByRole('slider');
    act(() => fireEvent.keyDown(slider, { key: 'End' }));
    act(() => fireEvent.keyUp(slider, { key: 'End' }));

    expect(bulges()[0].warp.payload).toEqual({ amount: 1 });
    act(() => store().undo());
    expect(bulges()[0].warp.payload).toEqual({ amount: 0.6 });
  });

  it('survives a save and reload, and an app without the plugin keeps it as is', () => {
    addBulge();
    const [saved] = objectLayersToCreateDto(artworkLayerSet, bulges());
    const response = { ...saved, id: 42 } as unknown as LayerResponseDto;

    expect(layerResponseToEditorLayer(artworkLayerSet, response)).toMatchObject({
      serverId: 42,
      warp: { type: 'acme.bulge', payload: { amount: 0.6 } },
    });

    const withoutPlugin = createLayerSet({ ...BUILTIN_LAYERS });
    const kept = layerResponseToEditorLayer(withoutPlugin, response);
    expect(isUnknownKindLayer(kept)).toBe(true);
    const [resaved] = objectLayersToCreateDto(withoutPlugin, [kept]);
    expect(resaved.config).toEqual(saved.config);
  });
});
