import type { ArtworkLayerModelBase } from '@makeit-pod/core/artwork/plugin/api';

export const MOONPHASE_TYPE = 'MOONPHASE' as const;
export const MOONPHASE_API_TYPE = 'MOON_PHASE' as const;

export interface MoonphaseImage {
  src: string;
  width?: number;
  height?: number;
  name?: string;
}

export interface MoonphaseCustomStyle {
  id: string;
  name: string;
  images: MoonphaseImage[];
}

export interface MoonphasePersonalize {
  enabled: boolean;
  dateEnabled: boolean;
  styleEnabled: boolean;
  styles: string[];
}

export interface MoonphaseConfig {
  date: string;
  style: string;
  customStyles: MoonphaseCustomStyle[];
  personalize: MoonphasePersonalize;
}

export interface ArtworkMoonphaseLayer extends ArtworkLayerModelBase {
  type: typeof MOONPHASE_TYPE;
  opacity: number;
  transform: { flipX: boolean; flipY: boolean };
  moonphase: MoonphaseConfig;
}

export function isArtworkMoonphaseLayer(layer: unknown): layer is ArtworkMoonphaseLayer {
  const record = layer as Record<string, unknown> | null;
  return record?.type === MOONPHASE_TYPE && 'moonphase' in record;
}

declare module '@makeit-pod/core/artwork/plugin/kinds' {
  interface ArtworkLayerKindMap {
    moonphase: ArtworkMoonphaseLayer;
  }
}
