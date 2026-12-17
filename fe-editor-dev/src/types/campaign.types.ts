import type { MockupImageTransform, PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import type { CampaignOption, OptionType } from '@makeit-pod/core/personalization/options/types';
import type {
  CampaignArtworkPlacementRatio,
  CampaignArtworkTransforms,
} from '@makeit-pod/core/placement/model/placement';
import type { ArtworkPageSummaryDto, ScenarioApplyDto } from '@/lib/api/types.gen';

export type SelectionItemSource = 'library' | 'upload';

export interface SelectionItemPage {
  id: number;
  name: string;
  thumbnail?: string;
}

export interface SelectionItem {
  id: string;
  title: string;
  thumbnail?: string;
  pages?: SelectionItemPage[];
  source?: SelectionItemSource;
  uploading?: boolean;
}

export type CampaignPrintArea = PrintAreaData;

export type CampaignMockupSort =
  | 'name_a_to_z'
  | 'name_z_to_a'
  | 'updated_at_asc'
  | 'updated_at_desc';

export interface CampaignMockupDetail {
  printAreas: CampaignPrintArea[];
  imageTransform: MockupImageTransform;
}

export type CampaignArtworkPage = ArtworkPageSummaryDto;

export type CampaignSlotPages = Record<string, number>;

export interface CampaignArtworkSelection {
  artwork: SelectionItem | null;
  artworkPages: CampaignArtworkPage[];
  mockups: SelectionItem[];
  pageIds: CampaignSlotPages;
  transforms: CampaignArtworkTransforms;
  sharedRatio: CampaignArtworkPlacementRatio | null;
  lockAspectRatio: boolean;
}

export type VariantMockupLinks = Record<string, string>;

export interface StepCardData {
  name: string;
  thumbnails: string[];
  moreCount?: number;
}

export interface LayerBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ArtworkLayout {
  id: string;
  name: string;
  thumbnail?: string;
}

export interface DesignElement {
  id: string;
  name: string;
  type: OptionType;
  thumbnail?: string;
  bounds?: LayerBounds;
  boundsByBoard?: Record<string, LayerBounds>;
  layoutIds?: string[];
  sharedLayerId?: string | null;
  pageId?: number | null;
  draftOption?: CampaignOption;
}

export interface OptionScenario {
  id: ScenarioApplyDto['scenarioId'];
  label: string;
  isDefault: boolean;
  sourceFingerprint: string;
  options: CampaignOption[];
}

export interface OptionSetsResult {
  options: CampaignOption[];
  scenarioApply?: ScenarioApplyDto;
}

export type ProductStatus = 'active' | 'draft';

export interface CampaignProduct {
  id: string;
  legacyResourceId: string;
  name: string;
  thumbnail: string | null;
  status: ProductStatus;
  updatedAt: string | null;
  isSelectable: boolean;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  position: number;
  options: Record<string, string>;
}

export interface ProductVariantDimension {
  name: string;
  values: string[];
}

export interface ProductVariantsData {
  productId: string;
  title: string;
  dimensions: ProductVariantDimension[];
  variants: ProductVariant[];
}

export interface CampaignVariantMapping {
  productGid: string;
  variantGid: string;
  mockupId: string;
}

export type CampaignAction = 'draft' | 'publish' | 'unpublish';
