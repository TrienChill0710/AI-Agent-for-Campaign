import { mediaPathOf } from '@makeit-pod/core/artwork/bake/assets';
import { type LayerWireSpec, wireLeaf } from '@makeit-pod/core/artwork/plugin/api';
import type { PersonalizeWireKeys } from '@/lib/artwork/layerPersonalizationWire';
import type { MoonphaseCustomStyle } from './schema';

const MOONPHASE_PERSONALIZE_WIRE = {
  enabled: 'personalizeEnabled',
  dateEnabled: 'personalizeDateEnabled',
  styleEnabled: 'personalizeStyleEnabled',
  styles: 'personalizeStyles',
} as const satisfies PersonalizeWireKeys;

const customStylesToWire = (value: unknown) =>
  Array.isArray(value)
    ? (value as MoonphaseCustomStyle[]).map((style) => ({
        ...style,
        images: style.images.map((image) => ({
          ...image,
          src: mediaPathOf(image.src) ?? image.src,
        })),
      }))
    : value;

export const moonphaseWireSpec = {
  root: 'moonphase',
  shape: {
    date: true,
    style: true,
    customStyles: wireLeaf({ toWire: customStylesToWire }),
    personalize: MOONPHASE_PERSONALIZE_WIRE,
  },
} as const satisfies LayerWireSpec;
