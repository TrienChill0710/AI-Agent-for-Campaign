import type { FontEntry } from '@makeit-pod/core/artwork/engines/font/types';

const INTER_FACES = [
  {
    weight: 100,
    url: new URL('../../../../fonts/Inter_18pt-Thin.ttf', import.meta.url).toString(),
  },
  {
    weight: 400,
    url: new URL('../../../../fonts/Inter_18pt-Regular.ttf', import.meta.url).toString(),
  },
  {
    weight: 500,
    url: new URL('../../../../fonts/Inter_18pt-Medium.ttf', import.meta.url).toString(),
  },
  {
    weight: 600,
    url: new URL('../../../../fonts/Inter_18pt-SemiBold.ttf', import.meta.url).toString(),
  },
  {
    weight: 700,
    url: new URL('../../../../fonts/Inter_18pt-Bold.ttf', import.meta.url).toString(),
  },
  {
    weight: 800,
    url: new URL('../../../../fonts/Inter_18pt-ExtraBold.ttf', import.meta.url).toString(),
  },
  {
    weight: 900,
    url: new URL('../../../../fonts/Inter_18pt-Black.ttf', import.meta.url).toString(),
  },
];
const DM_MONO_LIGHT_SRC = new URL('../../../../fonts/DMMono-Light.ttf', import.meta.url).toString();
const DM_MONO_REGULAR_SRC = new URL(
  '../../../../fonts/DMMono-Regular.ttf',
  import.meta.url,
).toString();
const DM_MONO_MEDIUM_SRC = new URL(
  '../../../../fonts/DMMono-Medium.ttf',
  import.meta.url,
).toString();

export const BUILTIN_FONT_ENTRIES: FontEntry[] = [
  {
    family: 'Inter',
    origin: 'builtin',
    category: 'sans-serif',
    isVariable: false,
    weights: [100, 400, 500, 600, 700, 800, 900],
    minWeight: 100,
    maxWeight: 900,
    faces: INTER_FACES,
  },
  {
    family: 'DM Mono',
    origin: 'builtin',
    category: 'monospace',
    isVariable: false,
    weights: [100, 400, 500],
    faces: [
      { weight: 300, url: DM_MONO_LIGHT_SRC },
      { weight: 400, url: DM_MONO_REGULAR_SRC },
      { weight: 500, url: DM_MONO_MEDIUM_SRC },
    ],
  },
];
