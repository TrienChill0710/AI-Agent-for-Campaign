import type { PatternTileStyle } from '@makeit-pod/core/artwork/engines/pattern/tiles';

export const PRESET_PATTERN_STYLES: PatternTileStyle[] = ['stripes', 'dots', 'foil', 'glitter'];

export type PatternChoice =
  | { style: PatternTileStyle; imageSrc: null; imageName: null; imageAssetId: null }
  | { style: 'custom'; imageSrc: string; imageName: string; imageAssetId: number | null };

export const presetPatternChoice = (style: PatternTileStyle): PatternChoice => ({
  style,
  imageSrc: null,
  imageName: null,
  imageAssetId: null,
});

export const imagePatternChoice = (
  imageSrc: string,
  imageName: string,
  imageAssetId: number | null,
): PatternChoice => ({ style: 'custom', imageSrc, imageName, imageAssetId });

export const patternChoiceKey = (choice: PatternChoice): string =>
  choice.style === 'custom' ? choice.imageSrc : choice.style;
