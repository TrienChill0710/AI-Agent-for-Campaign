import { Images, type LucideIcon, RectangleEllipsis, TextCursorInput, Upload } from 'lucide-react';
import type { OptionType } from '@makeit-pod/core/personalization/options/types';

export const OPTION_TYPE_ICONS: Record<OptionType, LucideIcon> = {
  text_input: TextCursorInput,
  text_area: TextCursorInput,
  dropdown: RectangleEllipsis,
  dropdown_swatch: RectangleEllipsis,
  image_vector_swatch: Images,
  text_swatch: Images,
  image_upload: Upload,
  vector_upload: Upload,
};
