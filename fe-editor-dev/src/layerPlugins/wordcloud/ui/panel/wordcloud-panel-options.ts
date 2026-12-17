import type { SegmentedTabItem } from '@/components/system/SegmentedTab/SegmentedTab';
import { enumTileOptions } from '@/components/artwork/editor/panels/shared/tilePicker/enumTileOptions';
import { WS_SHAPE_OPTIONS } from '../../../wordsearch/ui/panel/wordsearchOptions';
import {
  MAX_MAIN_WORDS,
  MAX_OTHER_WORDS,
  MAX_WORD_LENGTH,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/limits';
import {
  WcDensity,
  WcPickerDirection,
  WcWarp,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/wordcloud.enum';

/** The picker offers the Word Search shapes only; template shapes are not in it. */
export const WC_SHAPE_OPTIONS = WS_SHAPE_OPTIONS;
/** Shapes only templates set are not in the picker (BA Q5): the field names them like this. */
export const WC_TEMPLATE_SHAPE_LABEL = 'Custom (template)';

/** The 21 Figma direction presets in picker order (template-only ones are not offered). */
export const WC_DIRECTION_OPTIONS = enumTileOptions(Object.values(WcPickerDirection), {
  // Stored as 'random-1' (see the enum), named 'Random' in Figma.
  [WcPickerDirection.RANDOM]: 'Random',
});

/** Figma warp picker order is alphabetical (`16282:113283`, duplicate Bowtie1 dropped). */
export const WC_WARP_OPTIONS = enumTileOptions(Object.values(WcWarp).sort());

export const WC_DENSITY_TABS: SegmentedTabItem[] = [
  { id: WcDensity.SPARSE, label: 'Sparse' },
  { id: WcDensity.NORMAL, label: 'Normal' },
  { id: WcDensity.DENSE, label: 'Dense' },
];

/** Panel messages (BA 2026-12-05 rules). */
export const WC_MESSAGES = {
  mainRequired: 'Enter a main word',
  mainLimit: `Up to ${MAX_MAIN_WORDS} main words`,
  mainInvalid: `Letters a–z, A–Z and digits only, up to ${MAX_WORD_LENGTH} characters`,
  otherInvalid: `Letters a–z, A–Z, digits and spaces only, up to ${MAX_WORD_LENGTH} characters`,
  otherLimit: `Up to ${MAX_OTHER_WORDS} other words`,
  repeatTooltip: 'Repeat other words up to Max words.',
  // TODO(OQ-16): wording from PO.
  // The engine already shrinks a main word down to Min size before giving up.
  mainNotFit: 'A main word does not fit: lower Min size, shorten it or choose another shape.',
  layoutFailed: 'Could not lay the words out, try Generate again.',
} as const;

/** Buyer preview input rules (same limits as the seller, BA 2026-12-05). */
export const WC_BUYER_RULES = [
  `Use letters (a-z, A-Z) and numbers only, up to ${MAX_WORD_LENGTH} characters per word.`,
  `Up to ${MAX_MAIN_WORDS} main words, each one word without spaces.`,
  `Up to ${MAX_OTHER_WORDS} other words; separate them by typing enter or comma.`,
];
