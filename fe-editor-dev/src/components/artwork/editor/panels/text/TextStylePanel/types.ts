import type { TextStyle } from '@/stores/artwork/textStyleStore';

export type StyleDraft = Omit<TextStyle, 'id'>;

export type PanelView = 'list' | 'create' | 'edit';

export const DEFAULT_DRAFT: StyleDraft = {
  name: '',
  family: 'Inter',
  weight: 700,
  layoutMode: 'fit-width-box',
  size: 12,
  lineHeight: null,
  letterSpacing: 0,
  align: 'center',
};
