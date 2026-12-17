import { Flower, Image, Smile, SwatchBook, Type } from 'lucide-react';
import type { SortOption } from '@/components/common/SortDropdown';
import { type AssetUploadPolicy, hasExtension, MB } from '@/utils/assetUpload.util';
import routers from '@/constants/router.constant';
import type { IconProps } from '@/interfaces/sidebar.interface';

export const LIBRARY_NAME_MAX_LENGTH = 100;
export const SWATCH_NAME_MAX_LENGTH = 100;
export const LIBRARY_SEARCH_MAX_LENGTH = 255;

/** What a colour starts as, in the new-palette modal and the palette page's Add alike. */
export const NEW_SWATCH_COLOR = '#CECECE';
export const ELEMENTS_PAGE_LIMIT = 20;

export const PANEL_MOTION = { duration: 260, easing: 'cubic-bezier(0.2, 0, 0, 1)' } as const;

export const assetPanelClass =
  'w-(--width-property-panel) bg-(--background-common-surface) rounded-xl py-5';

export const assetPageLimit = 20;

export const assetSwatchPageLimit = 40;

export const FONT_FILE_PATTERN = /\.(ttf|otf|woff2?)(\?.*)?$/i;

export const assetSortOptions: Array<SortOption> = [
  { key: 'name_asc', label: 'Name (A → Z)' },
  { key: 'name_desc', label: 'Name (Z → A)' },
  { key: 'recently_created', label: 'Recently created' },
  { key: 'recently_updated', label: 'Recently updated' },
  { key: 'none', label: 'None' },
];

export const assetGroupSortOptions: Array<SortOption> = [
  ...assetSortOptions.slice(0, -1),
  { key: 'number_of_items', label: 'Number of items' },
  { key: 'none', label: 'None' },
];

export const clipartSortOptions: Array<SortOption> = assetSortOptions.filter(
  (option) => option.key !== 'none',
);

export const assetCollectionSortOptions: Array<SortOption> = clipartSortOptions;

export const ASSET_DEFAULT_SORT = 'recently_created';
export const CLIPART_DEFAULT_SORT = ASSET_DEFAULT_SORT;

export interface AssetCategoryItem {
  label: string;
  icon: React.ComponentType<IconProps>;
  href: string;
}

export interface AssetCategoryGroup {
  title: string;
  items: Array<AssetCategoryItem>;
}

export const assetCategories: Array<AssetCategoryGroup> = [
  {
    title: 'Elements',
    items: [
      { label: 'Clipart', icon: Image, href: routers.clipartLibrary.router },
      { label: 'Vector', icon: Flower, href: routers.vector.router },
      { label: 'Font', icon: Type, href: routers.font.router },
      { label: 'Pattern', icon: Image, href: routers.pattern.router },
      { label: 'Color', icon: SwatchBook, href: routers.color.router },
    ],
  },
  {
    title: 'Artwork',
    items: [{ label: 'Character', icon: Smile, href: routers.character.router }],
  },
];

export const assetGridColumns =
  'repeat(auto-fill, minmax(max(216px, calc((100% - (var(--asset-card-max-columns, 6) - 1) * 20px) / var(--asset-card-max-columns, 6))), 1fr))';

export const assetItemGridColumns =
  'repeat(auto-fill, minmax(max(var(--asset-item-min-width, 152px), calc((100% - (var(--asset-item-max-columns, 6) - 1) * 20px) / var(--asset-item-max-columns, 6))), 1fr))';

export const assetSwatchGridColumns =
  'repeat(auto-fill, minmax(max(121.5px, calc((100% - (var(--asset-swatch-max-columns, 6) - 1) * 16px) / var(--asset-swatch-max-columns, 6))), 1fr))';

const IMAGE_TYPES = ['image/png', 'image/jpeg'];
const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg'];
const SVG_TYPES = ['image/svg+xml'];

const isSvg = (file: File) => file.type === 'image/svg+xml' || hasExtension(file, ['.svg']);

export const assetUploadFormats = {
  clipart: {
    endpoint: 'clipart',
    kind: 'image',
    types: [...IMAGE_TYPES, 'image/webp', ...SVG_TYPES],
    extensions: [...IMAGE_EXTENSIONS, '.webp', '.svg'],
    accept: 'image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg',
    maxSize: () => 10 * MB,
    invalidMessage: 'Unsupported file format. Accepted: PNG, JPG, WEBP, SVG.',
    sizeMessage: () => 'File too large. Max size: 10 MB.',
    emptyFileMessage: 'File is empty or corrupted. Please choose another file.',
    emptyFolderMessage: 'No valid PNG, JPG, WEBP, or SVG files found in the selected folder.',
    batchLimitMessage: 'Cannot upload > 200 images at once.',
  },
  vector: {
    endpoint: 'vector',
    kind: 'vector',
    types: SVG_TYPES,
    extensions: ['.svg'],
    accept: 'image/svg+xml,.svg',
    maxSize: () => 10 * MB,
    invalidMessage: 'Unsupported file format. Accepted: SVG.',
    sizeMessage: () => 'File too large. Max size: 10 MB.',
    emptyFileMessage: 'File is empty or corrupted. Please choose another file.',
    emptyFolderMessage: 'No valid SVG files found in the selected folder.',
    batchLimitMessage: 'Cannot upload > 200 files at once.',
    partialMessage: (uploaded: number, failed: number) =>
      `${uploaded} vectors uploaded successfully. ${failed} files failed due to invalid format.`,
  },
  font: {
    endpoint: 'font',
    kind: 'font',
    types: ['font/ttf', 'font/otf', 'application/x-font-ttf', 'application/x-font-otf'],
    extensions: ['.ttf', '.otf'],
    accept: '.ttf,.otf',
    maxSize: () => 10 * MB,
    invalidMessage: 'Only TTF and OTF files are supported',
    sizeMessage: () => 'File size exceeds 10MB limit',
    emptyFileMessage: 'File is empty or corrupted. Please choose another file.',
    emptyFolderMessage: 'No valid TTF or OTF files found in the selected folder.',
    batchLimitMessage: 'Cannot upload > 200 files at once.',
  },
  pattern: {
    endpoint: 'pattern',
    kind: 'pattern',
    types: [...IMAGE_TYPES, 'image/webp', ...SVG_TYPES],
    extensions: [...IMAGE_EXTENSIONS, '.webp', '.svg'],
    accept: 'image/png,image/jpeg,image/webp,image/svg+xml,.svg',
    maxSize: (file: File) => (isSvg(file) ? 5 * MB : 10 * MB),
    invalidMessage: 'Unsupported file format. Accepted: PNG, JPG, WEBP, SVG.',
    sizeMessage: (file: File) =>
      isSvg(file)
        ? 'File size exceeds limit. Max size for SVG: 5 MB.'
        : 'File size exceeds limit. Max size for images: 10 MB.',
    emptyFileMessage: 'File is empty or corrupted. Please choose another file.',
    emptyFolderMessage:
      'No valid pattern files found in folder. Accepted formats: PNG, JPG, WEBP, SVG.',
    batchLimitMessage: 'You can upload up to 200 files at a time.',
    partialMessage: (uploaded: number, failed: number) =>
      `${uploaded} patterns uploaded. ${failed} files failed due to invalid format or size limit.`,
  },
  character: {
    endpoint: 'character',
    kind: 'character',
    types: [...IMAGE_TYPES, 'image/webp'],
    extensions: [...IMAGE_EXTENSIONS, '.webp'],
    accept: 'image/png,image/jpeg,image/webp',
    maxSize: () => 5 * MB,
    invalidMessage: 'Only PNG, JPG, and WEBP files are supported',
    sizeMessage: () => 'File size exceeds 5MB limit',
    emptyFileMessage: 'File is empty or corrupted. Please choose another file.',
    emptyFolderMessage: 'No valid PNG, JPG, or WEBP files found in the selected folder.',
    batchLimitMessage: 'Cannot upload > 200 images at once.',
  },
} satisfies Record<string, AssetUploadPolicy>;

export type AssetUploadType = keyof typeof assetUploadFormats;
