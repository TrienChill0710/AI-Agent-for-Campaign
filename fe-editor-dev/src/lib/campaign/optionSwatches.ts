import type { CampaignOption, OptionValue } from '@makeit-pod/core/personalization/options/types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The colour of an image swatch value that has no picture, from the option's
 * `settings.swatches` (`{ value, color }` per item): be-editor keeps a preset swatch's colour
 * there because an option item has no colour of its own (a star map's preset styles).
 */
export function swatchColorOf(
  option: Pick<CampaignOption, 'settings'>,
  item: Pick<OptionValue, 'value'>,
): string | null {
  const swatches = option.settings.externalSettings?.swatches;
  if (!Array.isArray(swatches) || !item.value) return null;
  const swatch = swatches.find((entry) => isRecord(entry) && entry.value === item.value);
  return isRecord(swatch) && typeof swatch.color === 'string' && swatch.color !== ''
    ? swatch.color
    : null;
}
