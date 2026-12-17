import {
  type PersonalizationValueFacet,
  type PersonalizationValueKey,
  personalizationValueKeyOf,
} from '@makeit-pod/core/artwork/layers/personalization';
import type { OptionPreviewValues } from '@makeit-pod/core/personalization/preview';
import {
  getOptionValueLabel,
  getVisibleOptionValues,
} from '@makeit-pod/core/personalization/options/options';
import type {
  CampaignOption,
  Capitalization,
  OptionValue,
} from '@makeit-pod/core/personalization/options/types';
import { getPreviewValue, isOptionVisible } from '@makeit-pod/core/personalization/resolve';
import { OPTION_UPLOAD_TYPES, OPTION_VALUE_TYPES } from '@/constants/campaign.constants';
import { isDatePickerOption, isDesignOptionValue } from '@/lib/campaign/campaignOptionSets';
import {
  decodeStarMapSearchValue,
  isStarMapSearchOption,
  type StarMapSearchLocation,
} from '@/lib/campaign/starMapSearchValue';
import type { DesignElementSource } from './designElements';

/** A buyer's value for one option, as the preview applies it to the option's layer. */
export type PreviewLayerValue = {
  text?: string;
  src?: string;
  /** The chosen item's value, on a facet of the layer's own (a star map's style). */
  value?: string;
  date?: string;
  location?: StarMapSearchLocation;
  /** The chosen font: the preview registers `fontUrl` under `fontFamily` before drawing. */
  fontFamily?: string;
  fontUrl?: string;
  color?: string;
};

/** A layer's buyer values, by the value key of the option each came from. */
export type PreviewLayerValues = Partial<Record<PersonalizationValueKey, PreviewLayerValue>>;

export type PreviewLayerState = { hidden: true } | { hidden?: false; values: PreviewLayerValues };

export type PreviewLayerStates = ReadonlyMap<string, PreviewLayerState>;

const CAPITALIZE: Record<Capitalization, (text: string) => string> = {
  none: (text) => text,
  capitalize: (text) =>
    text.replace(/(^|\s)(\p{L})/gu, (_, gap, letter) => gap + letter.toUpperCase()),
  uppercase: (text) => text.toUpperCase(),
  lowercase: (text) => text.toLowerCase(),
};

export const applyTextSettings = (
  text: string,
  settings: Pick<CampaignOption['settings'], 'capitalization' | 'trimText'>,
): string => CAPITALIZE[settings.capitalization](settings.trimText ? text.trim() : text);

const selectedValueOf = (
  option: CampaignOption,
  valueId: string | null,
): { value: OptionValue; index: number } | null => {
  const values = getVisibleOptionValues(option);
  const index = values.findIndex((item) => item.id === valueId);
  return index >= 0 ? { value: values[index], index } : null;
};

const isLayerBaselineValue = (option: CampaignOption, value: OptionValue): boolean =>
  option.sourceBinding?.facet === 'BASELINE' && isDesignOptionValue(value);

/** Facets a layer reads its picture from (`sourceValueOf`), the upload first. */
const SOURCE_FACETS: readonly PersonalizationValueFacet[] = [
  'BASELINE',
  'PERSONALIZATION_UPLOAD',
  'PERSONALIZATION_ASSETS',
];

/** The facet a buyer value lands on in its layer: the option's own, else the baseline. */
const facetOf = (option: CampaignOption): PersonalizationValueFacet => {
  const facet = option.sourceBinding?.facet;
  return !facet || facet === 'LAYOUT_SELECTOR' ? 'BASELINE' : facet;
};

const valueKeyOf = (option: CampaignOption): PersonalizationValueKey =>
  personalizationValueKeyOf({
    facet: facetOf(option),
    capability: option.sourceBinding?.capability ?? option.capability,
  });

const styleValueOf = (
  key: PersonalizationValueKey,
  value: OptionValue,
  label: string,
): PreviewLayerValue | null | undefined => {
  if (key === 'TEXT_FONT') {
    const { fontFamily, fontUrl } = value;
    return fontFamily && fontUrl ? { fontFamily, fontUrl } : null;
  }
  if (key === 'TEXT_COLOR' || key === 'VECTOR_COLOR') {
    return value.color ? { color: value.color } : null;
  }
  if (key === 'TEXT_PATTERN') {
    const src = value.mediaUrl ?? value.thumbnail;
    return src ? { src, text: label } : null;
  }
  return undefined;
};

const layerValueOf = (
  option: CampaignOption,
  source: DesignElementSource,
  values: OptionPreviewValues,
): PreviewLayerValue | null => {
  const value = getPreviewValue(option, values);
  if (isDatePickerOption(option)) {
    return /^\d{4}-\d{2}-\d{2}$/.test(value.text) ? { date: value.text } : null;
  }
  if (isStarMapSearchOption(option)) {
    const search = decodeStarMapSearchValue(value.text);
    if (!search) return null;
    return {
      ...(search.date ? { date: search.date } : {}),
      ...(search.location ? { location: search.location } : {}),
    };
  }
  if (OPTION_UPLOAD_TYPES.includes(option.type)) {
    return value.upload ? { src: value.upload } : null;
  }
  if (OPTION_VALUE_TYPES.includes(option.type)) {
    const selected = selectedValueOf(option, value.valueId);
    if (!selected) return null;
    const label = getOptionValueLabel(selected.value, selected.index);
    const style = styleValueOf(valueKeyOf(option), selected.value, label);
    if (style !== undefined) return style;
    // A text element takes the label of a text value; an image swatch only ever gives an
    // image, even on a text element (a QR code's link under an older backend's swatch).
    if (source.type === 'text_input' && option.type !== 'image_vector_swatch') {
      return { text: label };
    }
    if (isLayerBaselineValue(option, selected.value)) return null;
    const src = selected.value.mediaUrl ?? selected.value.thumbnail;
    // A bare value on a picture facet would hide the picture another facet gives.
    const itemValue = selected.value.value;
    if (!src)
      return itemValue && !SOURCE_FACETS.includes(facetOf(option)) ? { value: itemValue } : null;
    return itemValue ? { src, value: itemValue } : { src };
  }
  const text = applyTextSettings(value.text, option.settings);
  return text && source.type === 'text_input' ? { text } : null;
};

const isAwaitingChoice = (
  option: CampaignOption,
  options: CampaignOption[],
  values: OptionPreviewValues,
): boolean => {
  const answered: OptionPreviewValues = { ...values };
  for (const condition of option.conditions ?? []) {
    const source = options.find((item) => item.id === condition.optionId);
    if (!source || condition.operator !== 'is_any_of' || condition.valueIds.length === 0) continue;
    if (getPreviewValue(source, values).valueId !== null) continue;
    answered[source.id] = { ...values[source.id], valueId: condition.valueIds[0] };
  }
  return isOptionVisible(option, options, answered);
};

export function previewLayerStateOf(
  boardId: string,
  sources: readonly DesignElementSource[],
  options: CampaignOption[],
  values: OptionPreviewValues,
): PreviewLayerStates {
  const states = new Map<string, PreviewLayerState>();
  const visibleLayerIds = new Set<string>();
  const hiddenLayerIds = new Set<string>();
  for (const option of options) {
    const source = sources.find((item) => item.id === option.sourceElementId);
    const layerId = source?.placements[boardId]?.layerId;
    if (!source || !layerId) continue;
    if (!isOptionVisible(option, options, values)) {
      if (isAwaitingChoice(option, options, values)) visibleLayerIds.add(layerId);
      else hiddenLayerIds.add(layerId);
      continue;
    }
    visibleLayerIds.add(layerId);
    const value = layerValueOf(option, source, values);
    if (!value) continue;
    const current = states.get(layerId);
    states.set(layerId, {
      values: { ...(current?.hidden ? null : current?.values), [valueKeyOf(option)]: value },
    });
  }
  for (const layerId of hiddenLayerIds) {
    if (!visibleLayerIds.has(layerId)) states.set(layerId, { hidden: true });
  }
  return states;
}
