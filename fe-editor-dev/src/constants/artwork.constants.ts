import SetupAllOverShirtIcon from '@/assets/icons/artwork-setup/all-over-shirt.svg';
import SetupCoffeeIcon from '@/assets/icons/artwork-setup/coffee.svg';
import SetupNotebookIcon from '@/assets/icons/artwork-setup/notebook.svg';
import SetupShirtIcon from '@/assets/icons/artwork-setup/shirt.svg';
import SetupStickerIcon from '@/assets/icons/artwork-setup/sticker.svg';
import ImportCanvaBack from '@/assets/images/artwork/import-canva-back.svg';
import ImportCanvaFront from '@/assets/images/artwork/import-canva-front.svg';
import ImportPsdBack from '@/assets/images/artwork/import-psd-back.svg';
import ImportPsdFront from '@/assets/images/artwork/import-psd-front.svg';
import NewProjectBack from '@/assets/images/artwork/new-project-back.svg';
import NewProjectFront from '@/assets/images/artwork/new-project-front.svg';
import type {
  CreateActionKind,
  SetupOption,
  ShadowStyle,
  SortKey,
  TabId,
} from '@/types/artwork.types';
import { getFontEntry } from '@/stores/artwork/fontRegistryStore';
import styles from '@/components/artwork/artwork.module.css';

export const ARTWORK_PAGE_SIZE = 20;

/**
 * "View tutorial" link in the Pages onboarding panel.
 * TODO(pages-tutorial): placeholder — thay bằng URL tutorial thật.
 */
export const PAGES_TUTORIAL_URL = 'https://example.com/TODO-pages-tutorial';

export const SHARED_LAYER_TUTORIAL_URL = 'https://example.com/TODO-shared-layer-tutorial';

export const ADD_LAYOUT_TUTORIAL_URL = 'https://example.com/TODO-add-layout-tutorial';

export const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: 'alphabetical_asc', label: 'Alphabetical (A -> Z)' },
  { key: 'alphabetical_desc', label: 'Alphabetical (Z -> A)' },
  { key: 'date_created', label: 'Date created' },
  { key: 'last_viewed', label: 'Last viewed' },
];

export const SETUP_OPTIONS: SetupOption[] = [
  {
    id: 'tshirt',
    name: 'T-Shirt',
    widthPx: 4200,
    heightPx: 4800,
    resolution: 300,
    icon: SetupShirtIcon,
  },
  {
    id: 'tshirt-all-over-print',
    name: 'T-Shirt (All over print)',
    widthPx: 4313,
    heightPx: 5387,
    resolution: 300,
    icon: SetupAllOverShirtIcon,
  },
  {
    id: 'mug',
    name: 'Mug',
    widthPx: 2448,
    heightPx: 1266,
    resolution: 300,
    icon: SetupCoffeeIcon,
  },
  {
    id: 'notebook-cover',
    name: 'Notebook Cover',
    widthPx: 4065,
    heightPx: 2850,
    resolution: 300,
    icon: SetupNotebookIcon,
  },
  {
    id: 'sticker',
    name: 'Sticker',
    widthPx: 825,
    heightPx: 525,
    resolution: 300,
    icon: SetupStickerIcon,
  },
];

export const FONT_WEIGHT_OPTIONS = [
  { value: '100', label: 'Thin' },
  { value: '400', label: 'Regular' },
  { value: '500', label: 'Medium' },
  { value: '600', label: 'SemiBold' },
  { value: '700', label: 'Bold' },
  { value: '800', label: 'Extra Bold' },
  { value: '900', label: 'Black' },
];

export type FontFamilyConfig = {
  uiValue: string;
  family: string;
  availableWeights: string[];
  defaultWeight: number;
};

export const FONT_FAMILY_REGISTRY: FontFamilyConfig[] = [
  {
    uiValue: 'Inter, sans-serif',
    family: 'Inter',
    availableWeights: ['100', '400', '500', '600', '700', '800', '900'],
    defaultWeight: 400,
  },
  {
    uiValue: '"DM Mono", monospace',
    family: 'DM Mono',
    availableWeights: ['100', '400', '500'],
    defaultWeight: 400,
  },
];

export const FONT_FAMILY_OPTIONS = FONT_FAMILY_REGISTRY.map((f) => f.uiValue);

const WEIGHT_LABELS: Record<number, string> = {
  100: 'Thin',
  200: 'Extra Light',
  300: 'Light',
  400: 'Regular',
  500: 'Medium',
  600: 'SemiBold',
  700: 'Bold',
  800: 'Extra Bold',
  900: 'Black',
};

export function getWeightLabel(weight: number): string {
  return WEIGHT_LABELS[weight] ?? String(weight);
}

export function getFontFamilyConfig(family: string): FontFamilyConfig | undefined {
  return FONT_FAMILY_REGISTRY.find((f) => f.family === family);
}

function getFamilyWeights(family: string): number[] | undefined {
  const config = getFontFamilyConfig(family);
  if (config) return config.availableWeights.map(Number);
  return getFontEntry(family)?.weights;
}

export function getAvailableWeightOptions(family: string) {
  const weights = getFamilyWeights(family);
  if (!weights || weights.length === 0) return FONT_WEIGHT_OPTIONS;
  return weights.map((weight) => ({ value: String(weight), label: getWeightLabel(weight) }));
}

export function getFontDefaultWeight(family: string): number {
  const config = getFontFamilyConfig(family);
  if (config) return config.defaultWeight;
  const weights = getFontEntry(family)?.weights;
  if (!weights || weights.length === 0) return 400;
  return weights.includes(400) ? 400 : weights[0];
}

export function isFontWeightAvailable(family: string, weight: number): boolean {
  const weights = getFamilyWeights(family);
  if (!weights) return true;
  return weights.includes(weight);
}

export const PATTERN_OPTIONS = [
  { value: 'stripes', label: 'Stripe' },
  { value: 'dots', label: 'Dots' },
  { value: 'foil', label: 'Foil shine' },
  { value: 'glitter', label: 'Glitter' },
] as const;

export const STROKE_POSITION_OPTIONS = [
  { value: 'inside', label: 'Inside' },
  { value: 'center', label: 'Center' },
  { value: 'outside', label: 'Outside' },
] as const;

export const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'design', label: 'Design' },
  { id: 'personalize', label: 'Personalize' },
];

export const SHADOW_STYLES: ShadowStyle[] = ['drop', 'echo', 'glow'];

export function getFontFamilyLabel(fontFamily: string) {
  return fontFamily.split(',')[0]?.replaceAll('"', '') || fontFamily;
}

export function getCreateCardArt(kind: CreateActionKind) {
  if (kind === 'project') {
    return {
      back: NewProjectBack,
      front: NewProjectFront,
      cardClassName: styles.createCardPink,
      label: 'New Project',
    };
  }

  if (kind === 'psd') {
    return {
      back: ImportPsdBack,
      front: ImportPsdFront,
      cardClassName: styles.createCardBlue,
      label: 'Import PSD',
    };
  }

  return {
    back: ImportCanvaBack,
    front: ImportCanvaFront,
    cardClassName: styles.createCardPurple,
    label: 'Import Canva',
  };
}

export const PLACEHOLDER_IMAGE_SIZE = 136;
export const DYNAMIC_IMAGE_SIZE = 200;

export const ARTWORK_LIST_QUERY_KEY = ['artwork-list'];
