import type { OffsetPagination } from '@/types/api.types';
import type {
  ClipartRecord,
  CreateClipartItem,
  LibraryOrderDirection,
  MediaRecord,
  ThumbnailSaveFields,
  ThumbnailSourceFields,
} from '@/types/library.types';

export type ElementType = 'clipart' | 'vector' | 'font' | 'pattern' | 'color';

interface ElementRecordBase extends ThumbnailSourceFields {
  id: number;
  name: string;
  collectionId: number;
  numericalOrder: number;
  thumbnailMedia: MediaRecord | null;
  createdAt: string;
  updatedAt: string;
}

export type VectorColorType = 'single_color' | 'multi_color';

export interface VectorRecord extends ElementRecordBase {
  contentHash: string;
  format: string;
  colorType: VectorColorType;
  metadata: Record<string, unknown> | null;
  media: MediaRecord;
}

export interface FontRecord extends ElementRecordBase {
  normalizedName: string | null;
  familyName: string | null;
  weightName: string | null;
  weightValue: number | null;
  style: string | null;
  format: string;
  postscriptName: string | null;
  originalFilename: string | null;
  media: MediaRecord;
}

export interface PatternRecord extends ElementRecordBase {
  contentHash: string;
  format: string;
  width: number | null;
  height: number | null;
  hasAlpha: boolean | null;
  media: MediaRecord;
}

export type ColorFillType = 'solid' | 'gradient';
export type ColorGradientType = 'linear' | 'radial';

export interface GradientStop {
  position: number;
  hex: string;
  opacity: number;
}

export interface ColorRecord extends ElementRecordBase {
  fillType: ColorFillType;
  solidHex: string | null;
  solidOpacity: number | null;
  gradientType: ColorGradientType | null;
  gradientAngle: number | null;
  gradientStops: GradientStop[] | null;
}

export interface ElementRecordByType {
  clipart: ClipartRecord;
  vector: VectorRecord;
  font: FontRecord;
  pattern: PatternRecord;
  color: ColorRecord;
}

export interface CreateVectorItem extends CreateClipartItem {
  contentHash?: string;
  colorType?: VectorColorType;
  width?: number;
  height?: number;
}

export interface CreateFontItem extends CreateClipartItem {
  familyName?: string;
  weightName?: string;
  weightValue?: number;
  style?: string;
  postscriptName?: string;
  originalFilename?: string;
}

export interface CreatePatternItem extends CreateClipartItem {
  contentHash?: string;
  width?: number;
  height?: number;
  hasAlpha?: boolean;
}

export interface CreateColorItem {
  name: string;
  fillType: ColorFillType;
  solidHex?: string;
  solidOpacity?: number;
  gradientType?: ColorGradientType;
  gradientAngle?: number;
  gradientStops?: GradientStop[];
  thumbnailMediaId?: number | null;
}

export interface CreateElementItemByType {
  clipart: CreateClipartItem;
  vector: CreateVectorItem;
  font: CreateFontItem;
  pattern: CreatePatternItem;
  color: CreateColorItem;
}

export type ElementRecord = ElementRecordByType[ElementType];

export interface ElementItemListParams {
  libraryId: number | string;
  collectionId: number | string;
  page?: number;
  limit?: number;
  orderBy?: string;
  orderDirection?: LibraryOrderDirection;
}

export interface ElementItemPage<T extends ElementType> {
  items: ElementRecordByType[T][];
  pagination: OffsetPagination;
}

export interface ElementItemPageResponse<T extends ElementType> {
  data: { data: ElementRecordByType[T][]; pagination: OffsetPagination; timestamp: string };
  message: string;
  timestamp: string;
}

export interface ElementItemsResponse<T extends ElementType> {
  data: ElementRecordByType[T][];
  message: string;
  timestamp: string;
}

export interface ElementItemSearchResponse<T extends ElementType> {
  data: Record<string, ElementRecordByType[T][]>;
  message: string;
  timestamp: string;
}

export interface ElementItemResponse<T extends ElementType> {
  data: ElementRecordByType[T];
  message: string;
  timestamp: string;
}

export interface UpdateVectorBody extends ThumbnailSaveFields {
  name?: string;
  colorType?: VectorColorType;
}

export interface ReorderVectorBody {
  vectorId: number;
  prevId?: number;
  prevOrder?: number;
  nextId?: number;
  nextOrder?: number;
}

export interface UpdateFontBody extends ThumbnailSaveFields {
  name?: string;
  familyName?: string;
  weightName?: string;
  weightValue?: number;
  style?: string;
}

export interface ReorderFontBody {
  fontId: number;
  prevId?: number;
  prevOrder?: number;
  nextId?: number;
  nextOrder?: number;
}

export interface UpdatePatternBody extends ThumbnailSaveFields {
  name?: string;
}

export interface ReorderPatternBody {
  patternId: number;
  prevId?: number;
  prevOrder?: number;
  nextId?: number;
  nextOrder?: number;
}

export type UpdateColorBody = Partial<CreateColorItem> & ThumbnailSaveFields;

export interface ReorderColorBody {
  colorId: number;
  prevId?: number;
  prevOrder?: number;
  nextId?: number;
  nextOrder?: number;
}
