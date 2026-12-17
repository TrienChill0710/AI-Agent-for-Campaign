import { create } from 'zustand';
import type { ThumbnailCrop } from '@/components/library/ChangeThumbnailModal';

export interface ClipartItem {
  id: number;
  collectionId?: number;
  name: string;
  img: string;
  /** The uploaded picture itself, which the thumbnail is cropped from. */
  sourceImg?: string;
  /** Its own thumbnail, a picture apart from the clipart; unset until one is chosen. */
  thumbnailImg?: string;
  thumbnailCrop?: ThumbnailCrop;
  tags?: string[];
  size?: string;
  type?: string;
  dateCreated?: string;
  dateModified?: string;
}

export interface CollectionItem {
  id: number;
  name: string;
  clipartCount: number;
  tags?: string[];
  dateCreated?: string;
  dateModified?: string;
}

export interface CollectionData {
  id: number;
  name: string;
  clipartCount: number;
  tags: string[];
  dateCreated: string;
  dateModified: string;
  cliparts: ClipartItem[];
}

export type SelectionType = 'collection' | 'clipart' | null;

export interface SelectionState {
  type: SelectionType;
  id: number | null;
  collectionId?: number | null;
  libraryId?: number | null;
}

const defaultSelection: SelectionState = {
  type: null,
  id: null,
  collectionId: null,
  libraryId: null,
};

export interface ClipartStoreState {
  selection: SelectionState;
  setSelection: (selection: SelectionState) => void;
  clearSelection: () => void;
}

export const useClipartStore = create<ClipartStoreState>((set) => ({
  selection: { ...defaultSelection },
  setSelection: (selection) => set({ selection }),
  clearSelection: () => set({ selection: { ...defaultSelection } }),
}));
