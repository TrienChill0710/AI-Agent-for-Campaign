import { generateLayerId } from '@makeit-pod/core/artwork/plugin/api';
import type { ArtworkMoonphaseLayer, MoonphaseConfig } from './schema';
import { MoonStyleId } from './styles';

export const MOONPHASE_ID_PREFIX = 'moonphase';
export const MOONPHASE_LABEL = 'Moonphase';
export const DEFAULT_MOONPHASE_DATE = '2026-01-01';
export const DEFAULT_MOONPHASE_SIZE = 136;
export const UNTITLED_STYLE_NAME = 'Untitled';

export function defaultMoonphaseConfig(): MoonphaseConfig {
  return {
    date: DEFAULT_MOONPHASE_DATE,
    style: MoonStyleId.LIGHT,
    customStyles: [],
    personalize: {
      enabled: true,
      dateEnabled: true,
      styleEnabled: true,
      styles: [MoonStyleId.LIGHT],
    },
  };
}

export function cloneMoonphaseConfig(config: MoonphaseConfig): MoonphaseConfig {
  return {
    ...config,
    customStyles: config.customStyles.map((style) => ({
      ...style,
      images: style.images.map((image) => ({ ...image })),
    })),
    personalize: { ...config.personalize, styles: [...config.personalize.styles] },
  };
}

export function generateMoonphaseLayerId(rawId?: string | number): string {
  return generateLayerId(MOONPHASE_ID_PREFIX, rawId);
}

export function createDefaultMoonphaseLayer({
  id,
  x,
  y,
  zCoordinate,
  size = DEFAULT_MOONPHASE_SIZE,
}: {
  id?: string;
  x: number;
  y: number;
  zCoordinate: number;
  size?: number;
}): ArtworkMoonphaseLayer {
  return {
    id: id ?? generateMoonphaseLayerId(),
    type: 'MOONPHASE',
    name: MOONPHASE_LABEL,
    xCoordinate: x,
    yCoordinate: y,
    width: size,
    height: size,
    zCoordinate,
    rotation: 0,
    opacity: 100,
    transform: { flipX: false, flipY: false },
    moonphase: defaultMoonphaseConfig(),
  };
}

export function createMoonphaseLayerInBox(box: {
  x: number;
  y: number;
  width: number;
  height: number;
}): ArtworkMoonphaseLayer {
  const size = Math.round(Math.min(box.width, box.height));
  return createDefaultMoonphaseLayer({
    x: Math.round(box.x + (box.width - size) / 2),
    y: Math.round(box.y + (box.height - size) / 2),
    zCoordinate: 0,
    size,
  });
}
