import type React from 'react';
import Skew1Icon from '@/assets/icons/skew1.svg';
import Skew2Icon from '@/assets/icons/skew2.svg';
import Skew3Icon from '@/assets/icons/skew3.svg';
import Skew4Icon from '@/assets/icons/skew4.svg';
import Skew5Icon from '@/assets/icons/skew5.svg';
import Skew6Icon from '@/assets/icons/skew6.svg';
import { SKEW_PRESETS, type SkewPreset } from '@makeit-pod/core/mockup/transform/skewPresets';

// ============================================
// STORE KEYS
// ============================================
export const DEFAULT_MOCKUP_KEY = '__default__';
export const ARTWORK_ONBOARDING_STORAGE_KEY = 'makeit.artwork.editor.onboarding.dismissed';

// ============================================
// ANIMATION
// ============================================
export const REVEAL_ANIMATION_DURATION_MS = 1500;

// ============================================
// PRINT AREA - STYLING
// ============================================
export const PRINT_AREA_FILL = 'rgba(17, 136, 255, 0.1)';
export const PRINT_AREA_STROKE = '#1188FF';
export const PRINT_AREA_CORNER_SIZE = 12;
export const PRINT_AREA_CORNER_STYLE = 'circle' as const;

// ============================================
// SKEW TRANSFORM
// ============================================
export const SKEW_ONBOARDING_STORAGE_KEY = 'makeit.editor.skewOnboarding.dismissed';

export type SkewPresetOption = SkewPreset & {
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
};

const SKEW_PRESET_ICONS = [Skew1Icon, Skew2Icon, Skew3Icon, Skew4Icon, Skew5Icon, Skew6Icon];

/** The skew presets as shown in the panel, each with its icon. */
export const SKEW_PRESET_OPTIONS: SkewPresetOption[] = SKEW_PRESETS.map((preset, index) => ({
  ...preset,
  icon: SKEW_PRESET_ICONS[index],
}));

// ============================================
// PERSPECTIVE TRANSFORM
// ============================================
export const PERSPECTIVE_ONBOARDING_STORAGE_KEY = 'makeit.editor.perspectiveOnboarding.dismissed';

// ============================================
// WARP TRANSFORM
// ============================================
export const WARP_ONBOARDING_STORAGE_KEY = 'makeit.editor.warpOnboarding.dismissed';

export const WARP_SLIDERS: {
  key: 'strength' | 'horizontal' | 'vertical';
  label: string;
  min: number;
  max: number;
  unit: string;
}[] = [
  { key: 'strength', label: 'Strength', min: -45, max: 45, unit: '°' },
  { key: 'horizontal', label: 'Horizontal', min: -45, max: 45, unit: '°' },
  { key: 'vertical', label: 'Vertical', min: -45, max: 45, unit: '°' },
];

// ============================================
// LAYOUT
// ============================================
export const LEFT_PANEL_WIDTH = 260;
export const MOCKUP_THUMBNAIL_SIZE = 64; // w-16 h-16

// ============================================
// IMAGE FALLBACK
// ============================================
export const DEFAULT_IMAGE_SIZE = 100;
export const FALLBACK_IMAGE_URL = '/images/fallback.webp';
