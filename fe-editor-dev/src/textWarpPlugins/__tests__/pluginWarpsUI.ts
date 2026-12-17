import { BUILTIN_TEXT_WARP_UI } from '@/components/artwork/editor/textWarps/builtinTextWarpUI';
import {
  createTextWarpUISet,
  type TextWarpUIByType,
} from '@/components/artwork/editor/textWarps/textWarpUI';
import { acmeBulgeWarpUI } from '@/textWarpPlugins/acme.bulge/ui';
import { pluginWarpsLayerSet } from './pluginWarpsLayerSet';

/**
 * The app's warp UI set with the test warp plugins of `pluginWarpsLayerSet` composed. Mock
 * `@/lib/artwork/layerSet` with `pluginWarpsLayerSet` too.
 *
 * ```ts
 * vi.mock('@/components/artwork/editor/textWarpKinds', async () =>
 *   (await import('@/textWarpPlugins/__tests__/pluginWarpsUI')).textWarpKindsModule());
 * ```
 */
export function textWarpKindsModule() {
  return {
    textWarpUI: createTextWarpUISet(pluginWarpsLayerSet.textWarps, {
      ...BUILTIN_TEXT_WARP_UI,
      'acme.bulge': acmeBulgeWarpUI,
      'acme.ring': { type: 'acme.ring', label: 'Ring', Icon: () => null },
    } as TextWarpUIByType),
  };
}
