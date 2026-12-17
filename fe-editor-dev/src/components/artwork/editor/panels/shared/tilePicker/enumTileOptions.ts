import type { TilePickerOption } from './TilePickerSection';

/** 'pill-outline' → 'Pill outline'. */
const sentenceCase = (value: string) =>
  value.replace(/-/g, ' ').replace(/^./, (first) => first.toUpperCase());

/**
 * Picker options of enum values in the given order, labelled from the value
 * ('horizontal-vertical-2' → 'Horizontal vertical 2') unless `labels` names it otherwise.
 */
export function enumTileOptions<T extends string>(
  values: readonly T[],
  labels: Partial<Record<T, string>> = {},
): TilePickerOption<T>[] {
  return values.map((value) => ({ value, label: labels[value] ?? sentenceCase(value) }));
}
