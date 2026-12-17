'use client';

import SectionDivider from '@/components/storefront-settings/SectionDivider';
import FieldPlacementSection from '@/components/storefront-settings/sections/FieldPlacementSection';
import OptionFormSection from '@/components/storefront-settings/sections/OptionFormSection';
import OtherSettingsSection from '@/components/storefront-settings/sections/OtherSettingsSection';
import SwatchStylesSection from '@/components/storefront-settings/sections/SwatchStylesSection';
import TooltipTypeSection from '@/components/storefront-settings/sections/TooltipTypeSection';
import {
  isFieldPlacementSelectorAvailable,
  isFieldPlacementValid,
  isScrollbarSettingAvailable,
  isSwatchCustomSizeAvailable,
  isTooltipPlaceholderAvailable,
} from '@/types/storefront-settings-availability';
import type { ColorOpacityField, StorefrontSettings } from '@/types/storefront-settings.types';

export interface OptionStylesScreenProps {
  settings: StorefrontSettings;
  onChange: <K extends keyof StorefrontSettings>(key: K, value: StorefrontSettings[K]) => void;
  /**
   * Raised while one of the `Option form` surface properties — background
   * colour, border colour, corner radius — is hovered or focused. The preview's
   * option form is outlined for as long as it is `true`.
   *
   * Scoped to that section's three rows, not the whole screen: they are the
   * only properties that repaint the form's own surface. Swatches, tooltips and
   * the field-placement group style what sits *inside* the form, so outlining
   * the panel for them would point at the wrong element.
   */
  onOptionFormHoverChange?: (isHovered: boolean) => void;
  /**
   * Raised while a `Swatch option` property is hovered or focused — the
   * preview's swatch chips are outlined for as long as it is `true`.
   */
  onSwatchesHoverChange?: (isHovered: boolean) => void;
  /**
   * Raised while the `Tooltip type` section is hovered or focused — the
   * preview's `Select type` swatches are outlined for as long as it is `true`.
   */
  onTooltipHoverChange?: (isHovered: boolean) => void;
}

/**
 * Screen: "Option styles" (Figma `184:129322`).
 *
 * Five sections: option form styling, swatch styles, tooltip type, the two
 * grouped experience toggles, and the developer field-placement group.
 */
export default function OptionStylesScreen({
  settings,
  onChange,
  onOptionFormHoverChange,
  onSwatchesHoverChange,
  onTooltipHoverChange,
}: OptionStylesScreenProps) {
  /* `colorOpacity` is one record of three alphas, so a single-field write has
     to rebuild it — the flat `onChange` writes whole values by key. */
  const setColorOpacity = (field: ColorOpacityField, value: number) =>
    onChange('colorOpacity', { ...settings.colorOpacity, [field]: value });

  return (
    <>
      <OptionFormSection
        backgroundColor={settings.optionFormBackgroundColor}
        onBackgroundColorChange={(value) => onChange('optionFormBackgroundColor', value)}
        backgroundOpacity={settings.colorOpacity.optionFormBackground}
        onBackgroundOpacityChange={(value) => setColorOpacity('optionFormBackground', value)}
        borderColor={settings.optionFormBorderColor}
        onBorderColorChange={(value) => onChange('optionFormBorderColor', value)}
        borderOpacity={settings.colorOpacity.optionFormBorder}
        onBorderOpacityChange={(value) => setColorOpacity('optionFormBorder', value)}
        cornerRadiusMode={settings.optionFormCornerRadiusMode}
        onCornerRadiusModeChange={(value) => onChange('optionFormCornerRadiusMode', value)}
        cornerRadius={settings.optionFormCornerRadius}
        onCornerRadiusChange={(value) => onChange('optionFormCornerRadius', value)}
        onHoverChange={onOptionFormHoverChange}
      />

      <SectionDivider />

      <SwatchStylesSection
        swatchType={settings.swatchType}
        onSwatchTypeChange={(value) => onChange('swatchType', value)}
        swatchSize={settings.swatchSize}
        onSwatchSizeChange={(value) => onChange('swatchSize', value)}
        swatchCustomSize={settings.swatchCustomSize}
        onSwatchCustomSizeChange={(value) => onChange('swatchCustomSize', value)}
        isSwatchCustomSizeAvailable={isSwatchCustomSizeAvailable(settings)}
        selectionColor={settings.selectionColor}
        onSelectionColorChange={(value) => onChange('selectionColor', value)}
        selectionOpacity={settings.colorOpacity.swatchSelection}
        onSelectionOpacityChange={(value) => setColorOpacity('swatchSelection', value)}
        onHoverChange={onSwatchesHoverChange}
      />

      <SectionDivider />

      <TooltipTypeSection
        tooltipType={settings.tooltipType}
        onTooltipTypeChange={(value) => onChange('tooltipType', value)}
        tooltipPlaceholder={settings.tooltipPlaceholder}
        onTooltipPlaceholderChange={(value) => onChange('tooltipPlaceholder', value)}
        isTooltipPlaceholderAvailable={isTooltipPlaceholderAvailable(settings)}
        onHoverChange={onTooltipHoverChange}
      />

      <SectionDivider />

      <OtherSettingsSection
        collapseOptionGroups={settings.collapseOptionGroups}
        onCollapseOptionGroupsChange={(value) => onChange('collapseOptionGroups', value)}
        constrainOptionList={settings.constrainOptionList}
        onConstrainOptionListChange={(value) => onChange('constrainOptionList', value)}
        isConstrainOptionListAvailable={isScrollbarSettingAvailable(settings)}
      />

      <SectionDivider />

      <FieldPlacementSection
        fieldPlacement={settings.fieldPlacement}
        onFieldPlacementChange={(value) => onChange('fieldPlacement', value)}
        fieldPlacementSelector={settings.fieldPlacementSelector}
        onFieldPlacementSelectorChange={(value) => onChange('fieldPlacementSelector', value)}
        isSelectorAvailable={isFieldPlacementSelectorAvailable(settings)}
        isSelectorValid={isFieldPlacementValid(settings)}
      />
    </>
  );
}
