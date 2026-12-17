'use client';

import { useRef, useState } from 'react';
import ScreenHeader from '@/components/storefront-settings/ScreenHeader';
import CtaButtonsScreen from '@/components/storefront-settings/screens/CtaButtonsScreen';
import OptionStylesScreen from '@/components/storefront-settings/screens/OptionStylesScreen';
import PreviewInteractionScreen from '@/components/storefront-settings/screens/PreviewInteractionScreen';
import SettingsMenu from '@/components/storefront-settings/SettingsMenu';
import {
  SettingsScreen,
  type ButtonStyleTarget,
  type PreviewDevice,
} from '@/enums/storefront-settings.enum';
import styles from '@/styles/storefront-settings/settings-shell.module.css';
import {
  PREVIEW_HIGHLIGHT_ARTWORK,
  PREVIEW_HIGHLIGHT_OPTION_FORM,
  PREVIEW_HIGHLIGHT_SWATCHES,
  PREVIEW_HIGHLIGHT_TOOLTIP,
  PREVIEW_HIGHLIGHT_UPLOAD_ARTWORK,
  type PreviewHighlightTarget,
} from '@/types/storefront-settings-preview-highlight';
import type {
  ButtonColorOpacity,
  PersonalizedButtonStyle,
  StorefrontSettings,
} from '@/types/storefront-settings.types';

/** Screen name shown in each drill-in header (Figma per-screen titles). */
const SCREEN_TITLES: Record<Exclude<SettingsScreen, SettingsScreen.MENU>, string> = {
  [SettingsScreen.PREVIEW_INTERACTION]: 'Preview image & interaction',
  [SettingsScreen.OPTION_STYLES]: 'Option styles',
  [SettingsScreen.CTA_BUTTONS]: 'CTA buttons',
};

export interface StorefrontSettingsSidebarProps {
  settings: StorefrontSettings;
  onChange: <K extends keyof StorefrontSettings>(key: K, value: StorefrontSettings[K]) => void;
  /** Writes one field of one CTA's style, for one device. */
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
   * Raised with the preview element the hovered section governs, or `null` on
   * leave — that element is outlined in the preview.
   */
  onHighlightChange?: (target: PreviewHighlightTarget) => void;
}

/**
 * Settings sidebar: a drill-in menu (Figma `190:233693`).
 *
 * The menu lists three behaviors; picking one replaces the column with that
 * behavior's screen. Only the *route* lives here — every setting value is owned
 * by the view above, so navigating away and back never resets a control.
 */
export default function StorefrontSettingsSidebar({
  settings,
  onChange,
  onButtonStyleChange,
  onButtonOpacityChange,
  onHighlightChange,
}: StorefrontSettingsSidebarProps) {
  const [screen, setScreen] = useState<SettingsScreen>(SettingsScreen.MENU);
  const isMenu = screen === SettingsScreen.MENU;

  /* The detail pane keeps rendering the last non-menu screen while the track
     slides back to the menu, so its content doesn't vanish mid-transition. */
  const lastDetailScreen = useRef<Exclude<SettingsScreen, SettingsScreen.MENU>>(
    SettingsScreen.PREVIEW_INTERACTION,
  );
  if (!isMenu) {
    lastDetailScreen.current = screen as Exclude<SettingsScreen, SettingsScreen.MENU>;
  }
  const detailScreen = lastDetailScreen.current;

  /* Navigating away unmounts the hovered section, which fires no pointerleave —
     so the outline would stay painted over a section that is gone. */
  const goToScreen = (next: SettingsScreen) => {
    onHighlightChange?.(null);
    setScreen(next);
  };

  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarTrack} data-open={!isMenu}>
        <div className={styles.sidebarPane} inert={!isMenu} aria-hidden={!isMenu}>
          <SettingsMenu onOpen={goToScreen} />
        </div>

        <div className={styles.sidebarPane} inert={isMenu} aria-hidden={isMenu}>
          <ScreenHeader
            title={SCREEN_TITLES[detailScreen]}
            onBack={() => goToScreen(SettingsScreen.MENU)}
          />

          {detailScreen === SettingsScreen.PREVIEW_INTERACTION && (
            <PreviewInteractionScreen
              settings={settings}
              onChange={onChange}
              onArtworkHoverChange={(isHovered) =>
                onHighlightChange?.(isHovered ? PREVIEW_HIGHLIGHT_ARTWORK : null)
              }
              onUploadArtworkHoverChange={(isHovered) =>
                onHighlightChange?.(isHovered ? PREVIEW_HIGHLIGHT_UPLOAD_ARTWORK : null)
              }
            />
          )}

          {detailScreen === SettingsScreen.OPTION_STYLES && (
            <OptionStylesScreen
              settings={settings}
              onChange={onChange}
              onOptionFormHoverChange={(isHovered) =>
                onHighlightChange?.(isHovered ? PREVIEW_HIGHLIGHT_OPTION_FORM : null)
              }
              onSwatchesHoverChange={(isHovered) =>
                onHighlightChange?.(isHovered ? PREVIEW_HIGHLIGHT_SWATCHES : null)
              }
              onTooltipHoverChange={(isHovered) =>
                onHighlightChange?.(isHovered ? PREVIEW_HIGHLIGHT_TOOLTIP : null)
              }
            />
          )}

          {detailScreen === SettingsScreen.CTA_BUTTONS && (
            <CtaButtonsScreen
              settings={settings}
              onChange={onChange}
              onButtonStyleChange={onButtonStyleChange}
              onButtonOpacityChange={onButtonOpacityChange}
              onButtonHoverChange={onHighlightChange}
            />
          )}
        </div>
      </div>
    </aside>
  );
}
