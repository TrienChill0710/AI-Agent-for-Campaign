import { BUILTIN_LAYERS, createLayerSet } from '@makeit-pod/core/artwork/layers/layerSet';
import { BUILTIN_TEXT_WARPS } from '@makeit-pod/core/artwork/layers/text/warp/registry';
import type { AnyTextWarpDefinition } from '@makeit-pod/core/artwork/layers/text/warp/types';
import { PLUGIN_API_VERSION, type Rect } from '@makeit-pod/core/artwork/plugin/api';
import { acmeBulgeWarpDefinition } from '@/textWarpPlugins/acme.bulge/data/definition';

/**
 * A payload-frame warp plugin for tests: circle's geometry under another type, so the
 * editor must handle it through the frame model rather than by name.
 */
export const acmeRingWarpDefinition = {
  ...BUILTIN_TEXT_WARPS.circle,
  type: 'acme.ring',
  apiVersion: PLUGIN_API_VERSION,
  insertion: {
    ...BUILTIN_TEXT_WARPS.circle.insertion,
    buildWarp: (box: Rect) => ({
      ...BUILTIN_TEXT_WARPS.circle.insertion.buildWarp(box),
      type: 'acme.ring',
    }),
  },
} as unknown as AnyTextWarpDefinition;

/**
 * The app's layer set with the test warp plugins composed: Bulge (envelope frame) and Ring
 * (payload frame). The app ships neither. Data only: the editor modules the UI set loads
 * read `@/lib/artwork/layerSet`, so a mock of it must not load them (see `pluginWarpsUI`).
 *
 * ```ts
 * vi.mock('@/lib/artwork/layerSet', async () =>
 *   (await import('@/textWarpPlugins/__tests__/pluginWarpsLayerSet')).layerSetModule());
 * ```
 */
export const pluginWarpsLayerSet = createLayerSet(
  { ...BUILTIN_LAYERS },
  {
    textWarps: {
      ...BUILTIN_TEXT_WARPS,
      'acme.bulge': acmeBulgeWarpDefinition,
      'acme.ring': acmeRingWarpDefinition,
    },
  },
);

export async function layerSetModule() {
  const { vi } = await import('vitest');
  const actual =
    await vi.importActual<typeof import('@/lib/artwork/layerSet')>('@/lib/artwork/layerSet');
  return {
    ...actual,
    artworkLayerSet: pluginWarpsLayerSet,
    artworkTextWarps: pluginWarpsLayerSet.textWarps,
    isSelectableArtworkLayer: pluginWarpsLayerSet.isSelectable,
    getArtworkLayerKind: pluginWarpsLayerSet.kindOf,
  };
}
