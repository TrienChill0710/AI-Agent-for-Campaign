import { SORT_OPTIONS } from '@/constants/artwork.constants';
import type { SortKey } from '@/types/artwork.types';
import type {
  ConditionLogic,
  ConditionOperator,
} from '@makeit-pod/core/personalization/conditions/types';
import { acceptFor } from '@/utils/uploadValidation.util';
import type {
  Capitalization,
  InputRestriction,
  OptionType,
} from '@makeit-pod/core/personalization/options/types';
import type { CampaignMockupSort } from '@/types/campaign.types';

export const CAMPAIGN_CANVAS_SIZE = 500;

export const CAMPAIGN_PRINT_AREA_STROKE = '#18181B';
export const CAMPAIGN_PRINT_AREA_STROKE_INACTIVE = '#A1A1AA';
export const CAMPAIGN_PRINT_AREA_DASH = [6, 6] as const;
export const CAMPAIGN_ARTWORK_GUIDE_COLOR = '#FF0000';

export const CAMPAIGN_DEFAULT_TITLE = 'Untitled campaign';
export const CAMPAIGN_TITLE_MAX_LENGTH = 100;

export const CAMPAIGN_MOCKUP_UPLOAD = { extensions: ['png', 'jpg', 'jpeg'] };
export const CAMPAIGN_MOCKUP_ACCEPTED_INPUT = acceptFor('image', CAMPAIGN_MOCKUP_UPLOAD);
export const CAMPAIGN_MOCKUP_UPLOAD_BULK_LIMIT = 20;

export const CAMPAIGN_STEP_PREVIEW_SIZE = 160;

export const CAMPAIGN_PAGE_PREVIEW_SIZE = 1000;

export const CAMPAIGN_PAGE_THUMBNAIL_SIZE = 320;
export const CAMPAIGN_THUMBNAIL_SIZE = 512;

export const CAMPAIGN_NOT_READY_MESSAGE =
  'This campaign is not ready to publish. Complete all steps first.';
export const CAMPAIGN_SAVE_FAILED_MESSAGE = 'Save failed. Please try again.';
export const CAMPAIGN_SCENARIO_OUTDATED_MESSAGE =
  'The artwork changed since this scenario was generated. Reopen option sets to review your options.';

export const campaignArtworkNodeId = (slotKey: string) => `campaign-artwork-${slotKey}`;

export const CAMPAIGN_MOCKUP_PAGE_SIZE = 20;

export const CAMPAIGN_MOCKUP_SORT_OPTIONS = [
  { key: 'name_a_to_z', label: 'Alphabetical (A → Z)' },
  { key: 'name_z_to_a', label: 'Alphabetical (Z → A)' },
  { key: 'updated_at_asc', label: 'Date created' },
  { key: 'updated_at_desc', label: 'Last viewed' },
] as const;

export const CAMPAIGN_MOCKUP_DEFAULT_SORT: CampaignMockupSort = 'name_a_to_z';

export const CAMPAIGN_ARTWORK_DEFAULT_SORT: SortKey = 'alphabetical_asc';

export const OPTION_TYPE_LABELS: Record<OptionType, string> = {
  text_input: 'Text input',
  text_area: 'Text area',
  dropdown: 'Dropdown',
  dropdown_swatch: 'Dropdown Swatch',
  image_vector_swatch: 'Image/Vector Swatch',
  text_swatch: 'Text Swatch',
  image_upload: 'Image Upload',
  vector_upload: 'Vector Upload',
};

export const CUSTOM_OPTION_SECTIONS: Array<{ title: string; types: OptionType[] }> = [
  { title: 'Text', types: ['text_input', 'text_area'] },
  {
    title: 'Option selector',
    types: ['dropdown', 'dropdown_swatch', 'image_vector_swatch', 'text_swatch'],
  },
  { title: 'Upload', types: ['image_upload', 'vector_upload'] },
];

export const OPTION_VALUE_TYPES: OptionType[] = [
  'dropdown',
  'dropdown_swatch',
  'image_vector_swatch',
  'text_swatch',
];

export const OPTION_UPLOAD_TYPES: OptionType[] = ['image_upload', 'vector_upload'];

export const OPTION_TYPE_FAMILIES: readonly OptionType[][] = [
  ['text_input', 'text_area'],
  OPTION_VALUE_TYPES,
];

export type ConditionInput = 'values' | 'text' | 'number' | 'none';

export interface ConditionOperatorItem {
  id: ConditionOperator;
  label: string;
  input: ConditionInput;
}

const VALUE_CONDITION_OPERATORS: ConditionOperatorItem[] = [
  { id: 'is_any_of', label: 'is any of', input: 'values' },
  { id: 'is_none_of', label: 'is none of', input: 'values' },
];

const TEXT_CONDITION_OPERATORS: ConditionOperatorItem[] = [
  { id: 'equals', label: 'equals', input: 'text' },
  { id: 'has_at_least', label: 'has at least', input: 'number' },
  { id: 'has_exactly', label: 'has exactly', input: 'number' },
];

const UPLOAD_CONDITION_OPERATORS: ConditionOperatorItem[] = [
  { id: 'has_upload', label: 'has an image uploaded', input: 'none' },
  { id: 'has_no_upload', label: 'has no image uploaded', input: 'none' },
];

export const CONDITION_OPERATORS: Record<OptionType, ConditionOperatorItem[]> = {
  text_input: TEXT_CONDITION_OPERATORS,
  text_area: TEXT_CONDITION_OPERATORS,
  dropdown: VALUE_CONDITION_OPERATORS,
  dropdown_swatch: VALUE_CONDITION_OPERATORS,
  image_vector_swatch: VALUE_CONDITION_OPERATORS,
  text_swatch: VALUE_CONDITION_OPERATORS,
  image_upload: UPLOAD_CONDITION_OPERATORS,
  vector_upload: UPLOAD_CONDITION_OPERATORS,
};

export const CONDITION_LOGIC_ITEMS: { id: ConditionLogic; label: string }[] = [
  { id: 'and', label: 'And' },
  { id: 'or', label: 'Or' },
];

export const INPUT_RESTRICTION_OPTIONS: Array<{ key: InputRestriction; label: string }> = [
  { key: 'none', label: 'No restriction' },
  { key: 'numbers_spaces', label: 'Only numbers (with spaces)' },
  { key: 'numbers', label: 'Only numbers (no spaces)' },
  { key: 'letters_spaces', label: 'Only letters (with spaces)' },
  { key: 'letters', label: 'Only letters (no spaces)' },
  { key: 'custom', label: 'Custom' },
];

export const CAPITALIZATION_OPTIONS: Array<{ key: Capitalization; label: string }> = [
  { key: 'none', label: 'No capitalization' },
  { key: 'capitalize', label: 'Capitalize words' },
  { key: 'uppercase', label: 'Uppercase' },
  { key: 'lowercase', label: 'Lowercase' },
];

export const OPTION_VALUE_COLLAPSED_COUNT = 5;

export const PREVIEW_PLACEHOLDER = 'Placeholder';

export const PREVIEW_HELP_TEXT_PLACEHOLDER = 'Your help text shows here';

export const PREVIEW_UPLOAD_LIMIT = 1;

export const PREVIEW_LAYER_POPOVER_GAP = 24;

export const PREVIEW_SKELETON_CARD_COUNT = 6;

export const CAMPAIGN_LIST_PAGE_SIZE = 50;

export const CAMPAIGN_MAX_PRODUCTS = 50;
export const SHOPIFY_PRODUCTS_PAGE_SIZE = 100;
export const SHOPIFY_VARIANTS_PAGE_SIZE = 250;
export const PRODUCT_MODIFIED_FORMAT = 'ddd DD MMM, YYYY. HH:mm';

export const CAMPAIGN_SORT_OPTIONS = SORT_OPTIONS.filter((option) => option.key !== 'last_viewed');

export const CAMPAIGN_TOOLBAR_GAP = 48;
