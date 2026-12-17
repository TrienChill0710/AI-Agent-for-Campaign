import type { FilterType, MockupCategory } from '@/enums/mockup.enum';

export interface TemplateImage {
  id: string;
  name: string;
  preview: string;
  category: MockupCategory;
  productType?: string;
  color?: string;
  printArea?: string;
  /** Server-side product image ID */
  productImageId?: number;
}

export interface FilterOption {
  id: string;
  label: string;
  color?: string;
}

export interface SelectedFilter {
  type: FilterType;
  id: string;
  label: string;
  color?: string;
}

export interface MockupFilterValues {
  productTypes: string[];
  colors: string[];
  printAreas: string[];
}

// Selected mockup for editor
export interface SelectedMockup {
  id: string;
  name: string;
  preview: string;
  category: MockupCategory;
  /** Server-side product image ID (from upload response) */
  productImageId?: number;
}
