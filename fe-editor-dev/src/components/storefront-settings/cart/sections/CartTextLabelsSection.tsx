'use client';

import TextField from '@/components/system/TextField/TextField';
import { CartPreviewHighlight } from '@/enums/storefront-cart-settings.enum';
import { previewHoverHandlers } from '@/lib/storefront-settings/preview-hover-handlers';
import type { CartLabelKey as LabelKey } from '@/lib/storefront-settings/resolve-cart-label-with-default-fallback';
import shellStyles from '@/styles/storefront-settings/settings-shell.module.css';
import {
  type CartPageSettings,
  DEFAULT_CART_PAGE_SETTINGS,
} from '@/types/storefront-cart-settings.types';
import CartSettingsSection from './CartSettingsSection';

/**
 * Field per label (Figma `608:74961`); placeholders show the default copy,
 * which the preview falls back to when a field is cleared.
 * `highlight` is the preview button the label is painted on — the editor title
 * is a heading, not a button, so it has none.
 */
const LABEL_FIELDS: ReadonlyArray<{
  key: LabelKey;
  label: string;
  highlight?: CartPreviewHighlight;
}> = [
  {
    key: 'editButtonLabel',
    label: 'Edit button label',
    highlight: CartPreviewHighlight.EDIT_BUTTON,
  },
  { key: 'editorTitle', label: 'Editor title' },
  {
    key: 'saveButtonLabel',
    label: 'Save button label',
    highlight: CartPreviewHighlight.SAVE_BUTTON,
  },
];

export interface CartTextLabelsSectionProps {
  settings: Pick<CartPageSettings, LabelKey>;
  onChange: (key: LabelKey, value: string) => void;
  /** Raised with the button a hovered field labels, or `null` on leave. */
  onHighlightChange?: (target: CartPreviewHighlight | null) => void;
}

/** "Text & labels" — copy the shopper sees, live in the preview (Figma `608:74959`). */
export default function CartTextLabelsSection({
  settings,
  onChange,
  onHighlightChange,
}: CartTextLabelsSectionProps) {
  return (
    <CartSettingsSection
      title='Text & labels'
      description='Customize the text customers see when editing personalization.'
    >
      {LABEL_FIELDS.map(({ key, label, highlight }) => (
        /* `display: contents` — catches the hover without changing the stack. */
        <div
          key={key}
          className={shellStyles.hoverGroup}
          {...previewHoverHandlers(
            highlight && ((isHovered) => onHighlightChange?.(isHovered ? highlight : null)),
          )}
        >
          <TextField
            label={label}
            placeholder={DEFAULT_CART_PAGE_SETTINGS[key]}
            value={settings[key]}
            onChange={(value) => onChange(key, value)}
          />
        </div>
      ))}
    </CartSettingsSection>
  );
}
