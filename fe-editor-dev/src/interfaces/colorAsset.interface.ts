import type { ThumbnailCrop } from '@/components/library/ChangeThumbnailModal';
import type { ColorFillType } from '@/types/element.types';
import type { TagRecord } from '@/types/library.types';

export interface SwatchStop {
  color: string;
  opacity: number;
}

/** A two-stop linear gradient, as the colour picker edits it. */
export interface SwatchGradient {
  start: SwatchStop;
  end: SwatchStop;
}

/** One colour on a palette grid: a circle plus its editable label. */
export interface SwatchItem {
  id: number;
  name: string;
  fillType: ColorFillType;
  hex: string;
  opacity?: number;
  gradient?: SwatchGradient;
  /** The swatch image FE drew and uploaded, or a picture the user chose. */
  thumbnailUrl?: string;
  thumbnailMediaId?: number;
  thumbnailCrop?: ThumbnailCrop;
  createdAt?: string;
  updatedAt?: string;
}

/** What the "New color" popover hands back: solid unless a gradient is set. */
export interface NewSwatch {
  name: string;
  hex: string;
  opacity: number;
  gradient?: SwatchGradient;
}

export interface PaletteItem {
  id: number;
  name: string;
  colors: string[];
  /** Shown on the card's thumbnail badge, over its stripes. */
  thumbnailUrl?: string;
  thumbnailCrop?: ThumbnailCrop;
  itemsCount?: number;
  tags?: TagRecord[];
  createdAt?: string;
  updatedAt?: string;
}
