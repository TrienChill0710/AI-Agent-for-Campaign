'use client';

import { useState } from 'react';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import SectionDivider from '@/components/storefront-settings/SectionDivider';
import ButtonStyleSection from '@/components/storefront-settings/sections/ButtonStyleSection';
import SharingToggleSection from '@/components/storefront-settings/sections/SharingToggleSection';
import TextField from '@/components/system/TextField/TextField';
import { ButtonStyleTarget, PreviewDevice } from '@/enums/storefront-settings.enum';
import styles from '@/styles/storefront-settings/button-style-fields.module.css';
import type {
  ButtonColorOpacity,
  PersonalizedButtonStyle,
  StorefrontSettings,
} from '@/types/storefront-settings.types';

const BUTTON_TEXT_LABEL = 'Button text';
/** Figma `190:187546` shows the empty-state copy, not the system default. */
const BUTTON_TEXT_PLACEHOLDER = 'Make personalization';

export interface CtaButtonsScreenProps {
  settings: StorefrontSettings;
  onChange: <K extends keyof StorefrontSettings>(key: K, value: StorefrontSettings[K]) => void;
  onButtonStyleChange: <K extends keyof PersonalizedButtonStyle>(
    target: ButtonStyleTarget,
    device: PreviewDevice,
    key: K,
    value: PersonalizedButtonStyle[K],
  ) => void;
  /** Writes one colour alpha of one CTA, for one device. */
  onButtonOpacityChange: (
    target: ButtonStyleTarget,
    device: PreviewDevice,
    field: keyof ButtonColorOpacity,
    value: number,
  ) => void;
  /**
   * Raised with the button whose style block is hovered, or `null` on leave —
   * outlines that CTA in the preview.
   */
  onButtonHoverChange?: (target: ButtonStyleTarget | null) => void;
}

/**
 * Screen: "CTA buttons" (Figma `190:191054`).
 *
 * Reuses `ButtonStyleSection` verbatim for both buttons. Each instance writes
 * through its own `ButtonStyleTarget`, so editing one can never touch the
 * other. `Button text` belongs to the Personalized button only — the Share
 * button has no such field in the design.
 *
 * The `Share button style` section (and its divider) only renders while
 * `showShareButton` is on — styling a hidden button is meaningless.
 */
export default function CtaButtonsScreen({
  settings,
  onChange,
  onButtonStyleChange,
  onButtonOpacityChange,
  onButtonHoverChange,
}: CtaButtonsScreenProps) {
  /** Reports this section's button on enter, and clears the target on leave. */
  const hoverHandler = (target: ButtonStyleTarget) => (isHovered: boolean) =>
    onButtonHoverChange?.(isHovered ? target : null);

  /* One scope per CTA, not one for the screen: the two sections carry their own
     device select in the design, so a merchant can style desktop Personalize
     and mobile Share without the two controls fighting. Pointer state — it
     picks which stored record the controls address and is never saved. */
  const [personalizedScope, setPersonalizedScope] = useState<PreviewDevice>(PreviewDevice.DESKTOP);
  const [shareScope, setShareScope] = useState<PreviewDevice>(PreviewDevice.DESKTOP);

  const personalizedStyle = settings.personalizedButtonStyle[personalizedScope];

  return (
    <>
      <ButtonStyleSection
        title='Personalized button'
        label='Personalized button'
        value={personalizedStyle}
        onChange={(key, value) =>
          onButtonStyleChange(ButtonStyleTarget.PERSONALIZED, personalizedScope, key, value)
        }
        opacities={settings.personalizedButtonOpacity[personalizedScope]}
        onOpacityChange={(field, value) =>
          onButtonOpacityChange(ButtonStyleTarget.PERSONALIZED, personalizedScope, field, value)
        }
        scope={personalizedScope}
        onScopeChange={setPersonalizedScope}
        onHoverChange={hoverHandler(ButtonStyleTarget.PERSONALIZED)}
      >
        {/* The label is stored per device (`personalizedButton.{device}.text`),
            so it writes through the same per-device writer as the styles —
            letting a merchant shorten it on mobile only. */}
        <TextField
          label={BUTTON_TEXT_LABEL}
          placeholder={BUTTON_TEXT_PLACEHOLDER}
          className={styles.buttonTextField}
          value={personalizedStyle.text}
          onChange={(value) =>
            onButtonStyleChange(ButtonStyleTarget.PERSONALIZED, personalizedScope, 'text', value)
          }
        />
      </ButtonStyleSection>

      <SectionDivider />

      <SharingToggleSection
        showShareButton={settings.showShareButton}
        onShowShareButtonChange={(value) => onChange('showShareButton', value)}
      />

      <CollapsibleSectionBody isExpanded={settings.showShareButton}>
        <SectionDivider />

        <ButtonStyleSection
          title='Share button style'
          label='Share button'
          value={settings.shareButtonStyle[shareScope]}
          onChange={(key, value) =>
            onButtonStyleChange(ButtonStyleTarget.SHARE, shareScope, key, value)
          }
          opacities={settings.shareButtonOpacity[shareScope]}
          onOpacityChange={(field, value) =>
            onButtonOpacityChange(ButtonStyleTarget.SHARE, shareScope, field, value)
          }
          scope={shareScope}
          onScopeChange={setShareScope}
          onHoverChange={hoverHandler(ButtonStyleTarget.SHARE)}
        />
      </CollapsibleSectionBody>
    </>
  );
}
