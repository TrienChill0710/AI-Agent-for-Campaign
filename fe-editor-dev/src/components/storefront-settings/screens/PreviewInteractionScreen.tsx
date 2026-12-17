'use client';

import { useState } from 'react';
import SectionDivider from '@/components/storefront-settings/SectionDivider';
import ImageUploadSection from '@/components/storefront-settings/sections/ImageUploadSection';
import PersonalizationOpensSection from '@/components/storefront-settings/sections/PersonalizationOpensSection';
import StickyPreviewSection from '@/components/storefront-settings/sections/StickyPreviewSection';
import ZoomModeSection from '@/components/storefront-settings/sections/ZoomModeSection';
import { PreviewDevice } from '@/enums/storefront-settings.enum';
import {
  isKeepArtworkVisibleAvailable,
  isMobileZoomAvailable,
} from '@/types/storefront-settings-availability';
import type { StorefrontSettings } from '@/types/storefront-settings.types';

export interface PreviewInteractionScreenProps {
  settings: StorefrontSettings;
  onChange: <K extends keyof StorefrontSettings>(key: K, value: StorefrontSettings[K]) => void;
  /**
   * Raised while a control governing the preview artwork is hovered — the
   * sticky-preview section, or one of the zoom-mode options. Both outline the
   * same artwork, so they share one channel rather than racing two.
   */
  onArtworkHoverChange?: (isHovered: boolean) => void;
  /**
   * Raised while an image-tool row is hovered — outlines the artwork inside
   * the personalize popup. A separate channel from `onArtworkHoverChange`:
   * the popup covers the storefront artwork, so the two are never both
   * visible and must not light each other.
   */
  onUploadArtworkHoverChange?: (isHovered: boolean) => void;
}

/**
 * Screen: "Preview image & interaction" (Figma `190:234346`).
 *
 * Four sections, hairline-separated. Dependent controls are gated by the pure
 * availability helpers, so a disabled toggle keeps its value across a
 * disable/re-enable cycle.
 */
export default function PreviewInteractionScreen({
  settings,
  onChange,
  onArtworkHoverChange,
  onUploadArtworkHoverChange,
}: PreviewInteractionScreenProps) {
  /* Local, not a saved setting: the scope only picks which device's value the
     cards below edit. Held in the draft it made `isDirty` true — and lit up
     Save — merely by switching the select, because the mapper never sends it
     and resets it to the default on load, so the draft and the server record
     could never agree again. Matches how the CTA sections scope themselves. */
  const [scope, setScope] = useState<PreviewDevice>(PreviewDevice.DESKTOP);

  return (
    <>
      <PersonalizationOpensSection
        scope={scope}
        onScopeChange={setScope}
        value={
          scope === PreviewDevice.MOBILE
            ? settings.mobilePreviewStyle
            : settings.desktopPreviewStyle
        }
        onChange={(value) =>
          onChange(
            scope === PreviewDevice.MOBILE ? 'mobilePreviewStyle' : 'desktopPreviewStyle',
            value,
          )
        }
      />

      <SectionDivider />

      <StickyPreviewSection
        isSelected={settings.keepArtworkVisible}
        onChange={(value) => onChange('keepArtworkVisible', value)}
        isAvailable={isKeepArtworkVisibleAvailable(settings)}
        onHoverChange={onArtworkHoverChange}
      />

      <SectionDivider />

      <ImageUploadSection
        settings={settings}
        onChange={onChange}
        onRowHoverChange={onUploadArtworkHoverChange}
      />

      <SectionDivider />

      <ZoomModeSection
        zoomMode={settings.zoomMode}
        onZoomModeChange={(value) => onChange('zoomMode', value)}
        enableZoomOnMobile={settings.enableZoomOnMobile}
        onEnableZoomOnMobileChange={(value) => onChange('enableZoomOnMobile', value)}
        isMobileZoomAvailable={isMobileZoomAvailable(settings)}
        onOptionHoverChange={onArtworkHoverChange}
      />
    </>
  );
}
