import type { LayerWireSpec } from '@makeit-pod/core/artwork/plugin/api';
import type { PersonalizeWireKeys } from '@/lib/artwork/layerPersonalizationWire';

const CALENDAR_PERSONALIZE_WIRE = {
  enabled: 'personalizeEnabled',
} as const satisfies PersonalizeWireKeys;

export const calendarWireSpec = {
  root: 'calendar',
  shape: {
    component: true,
    date: true,
    style: true,
    format: true,
    text: {
      fontFamily: true,
      fontWeight: true,
      fontSize: true,
      align: true,
      color: true,
      letterSpacing: true,
      textCase: true,
      italic: true,
    },
    grid: true,
    line: true,
    personalize: CALENDAR_PERSONALIZE_WIRE,
    linkId: true,
  },
} as const satisfies LayerWireSpec;
