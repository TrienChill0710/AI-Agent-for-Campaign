'use client';

import { BUILTIN_LAYER_UI } from '@/components/artwork/editor/layers/builtinLayerUI';
import { createLayerUISet, type LayerUIByKind } from '@/components/artwork/editor/layers/layerUI';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { calendarLayerUI } from '@/layerPlugins/calendar/ui';
import { moonphaseLayerUI } from '@/layerPlugins/moonphase/ui';

/**
 * The editor's layer kinds, UI half. A layer plugin adds one line here (its UI) and one in
 * `lib/artwork/layerSet` (its definition); `satisfies` fails when a declared kind has no UI.
 */
export const layerUI = createLayerUISet(artworkLayerSet, {
  ...BUILTIN_LAYER_UI,
  calendar: calendarLayerUI,
  moonphase: moonphaseLayerUI,
} satisfies LayerUIByKind);
