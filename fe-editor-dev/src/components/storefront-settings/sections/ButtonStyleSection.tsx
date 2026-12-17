'use client';

import { type ReactNode, useState } from 'react';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import CollapsibleSectionHeader from '@/components/storefront-settings/CollapsibleSectionHeader';
import ButtonStyleFields from '@/components/storefront-settings/controls/ButtonStyleFields';
import DeviceScopeSelect from '@/components/storefront-settings/controls/DeviceScopeSelect';
import type { PreviewDevice } from '@/enums/storefront-settings.enum';
import styles from '@/styles/StorefrontSettings.module.css';
import type {
  ButtonColorOpacity,
  ButtonStyle,
  ButtonStyleField,
} from '@/types/storefront-settings.types';

export interface ButtonStyleSectionProps {
  /** Accordion title, e.g. `Share button style` / `Personalized button style`. */
  title: string;
  /** Owning button, forwarded to `ButtonStyleFields` to prefix accessible names. */
  label: string;
  /** The style for the device currently in scope — the caller indexes it. */
  value: ButtonStyle;
  /**
   * Writes one of the eight shared style fields.
   *
   * `key` is tied to its value via `ButtonStyleField`, a per-field union rather
   * than a `<K extends keyof ButtonStyle>` method generic: a generic callback
   * is checked bivariantly, so the Personalize caller — whose own writer is
   * keyed on the wider `PersonalizedButtonStyle` — could not satisfy it. The
   * union pairs each field with exactly its own type, so a string into
   * `fontSize` is still rejected.
   */
  onChange: (...args: ButtonStyleField) => void;
  /**
   * Colour alphas for the device in scope, forwarded to the colour rows.
   * Indexed by the caller for the same reason as `value`.
   */
  opacities: ButtonColorOpacity;
  onOpacityChange: (field: keyof ButtonColorOpacity, value: number) => void;
  /**
   * Device this section is editing. Owned by the caller, because it selects
   * which of the two stored records `value` and `onChange` address — a local
   * state here would let the merchant switch to Mobile and still write Desktop.
   */
  scope: PreviewDevice;
  onScopeChange: (scope: PreviewDevice) => void;
  /**
   * Extra fields rendered inside the card, after the shared style controls —
   * the Personalized button's `Button text` input, which the Share button has
   * no equivalent of.
   */
  children?: ReactNode;
  /**
   * Raised while the pointer is over this section, so the preview can outline
   * the CTA these controls style.
   */
  onHoverChange?: (isHovered: boolean) => void;
}

/**
 * Reusable accordion shell for a button style block (Figma `190:191054`):
 * disclosure header with a device scope select, expanded by default, wrapping
 * the shared `ButtonStyleFields` in a bordered card.
 *
 * Used for both the Personalized and the Share button — so the title/label are
 * props, never hardcoded to one of them.
 */
export default function ButtonStyleSection({
  title,
  label,
  value,
  onChange,
  opacities,
  onOpacityChange,
  scope,
  onScopeChange,
  children,
  onHoverChange,
}: ButtonStyleSectionProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div
      className={styles.optionGroup}
      /* Pointer *enter/leave* rather than over/out: they do not re-fire as the
         pointer crosses the controls inside, so the preview outline stays
         steady instead of flickering. Focus mirrors it for keyboard users. */
      onPointerEnter={() => onHoverChange?.(true)}
      onPointerLeave={() => onHoverChange?.(false)}
      onFocus={() => onHoverChange?.(true)}
      onBlur={() => onHoverChange?.(false)}
    >
      <CollapsibleSectionHeader
        title={title}
        isExpanded={isExpanded}
        onToggleExpanded={() => setIsExpanded((prev) => !prev)}
        scopeControl={
          <DeviceScopeSelect value={scope} onChange={onScopeChange} sectionLabel={title} />
        }
      />
      <CollapsibleSectionBody isExpanded={isExpanded}>
        {/* Figma `277:121703` wraps the fields in a bordered card. */}
        <div className={styles.styleCard}>
          <ButtonStyleFields
            value={value}
            onChange={onChange}
            opacities={opacities}
            onOpacityChange={onOpacityChange}
            label={label}
          />
          {children}
        </div>
      </CollapsibleSectionBody>
    </div>
  );
}
