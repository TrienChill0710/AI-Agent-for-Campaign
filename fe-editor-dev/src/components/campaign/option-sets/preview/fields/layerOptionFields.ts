import type { ComponentType } from 'react';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import type { PersonalizationOption } from '@makeit-pod/core/artwork/plugin/api';
import { layerOptionPlan } from '@makeit-pod/core/personalization/layerPersonalization';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import type { InputOptionFieldProps } from '../types';
import UrlOptionField from './UrlOptionField';
import WordListOptionField from './WordListOptionField';

/** The option types a `TEXT_INPUT` of the option plan becomes in a campaign. */
const TEXT_TYPES: readonly CampaignOption['type'][] = ['text_input', 'text_area'];

/**
 * The option of `layer`'s plan that `option` was made from, when its text holds more than free
 * text (`input`). A custom option is the seller's: it keeps the field of its type, as does one
 * whose source layer is not in the previewed pages.
 */
export function optionPlanEntryOf(
  layer: SelectableArtworkLayer | null,
  option: Pick<CampaignOption, 'origin' | 'type' | 'sourceBinding'>,
): (PersonalizationOption & Required<Pick<PersonalizationOption, 'input'>>) | null {
  if (!layer || (option.origin ?? 'custom') === 'custom' || !TEXT_TYPES.includes(option.type)) {
    return null;
  }
  const facet = option.sourceBinding?.facet;
  const entry = layerOptionPlan(artworkLayerSet, layer).find(
    (planned) => planned.facet === facet && planned.type === 'TEXT_INPUT',
  );
  return entry?.input ? { ...entry, input: entry.input } : null;
}

/** The field for an option whose text holds `input`, whatever the kind of its source. */
export const inputOptionFieldOf = (
  input: PersonalizationOption['input'],
): ComponentType<InputOptionFieldProps> | null => {
  switch (input?.format) {
    case 'WORD_LIST':
      return WordListOptionField as ComponentType<InputOptionFieldProps>;
    case 'URL':
      return UrlOptionField as ComponentType<InputOptionFieldProps>;
    default:
      return null;
  }
};
