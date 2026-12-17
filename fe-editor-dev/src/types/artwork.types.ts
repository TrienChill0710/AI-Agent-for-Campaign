import type { ComponentType, SVGProps } from 'react';
export type SortKey =
  | 'none'
  | 'alphabetical_asc'
  | 'alphabetical_desc'
  | 'date_created'
  | 'last_viewed';
export type FilterKey = 'all' | 'project' | 'folder';
export type MovePanelMode = 'floating' | 'anchored';
export type CreateActionKind = 'project' | 'psd' | 'canva';
export type TabId = 'design' | 'personalize';
export type ShadowStyle = 'drop' | 'echo' | 'glow' | 'block' | 'line' | 'outline';
export type ArtworkContextAction =
  | 'rename'
  | 'duplicate'
  | 'move'
  | 'remove_from_folder'
  | 'delete';

export interface ArtworkItem {
  id: number;
  shopId: number;
  type: string;
  name: string;
  thumbnail?: string | null;
  createdAt: string;
  updatedAt: string;
  artworkCount?: number;
  folderId?: string;
}

export interface SetupOption {
  id: string;
  name: string;
  widthPx: number;
  heightPx: number;
  resolution: number;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
}

export interface RenameState {
  itemId: string;
  value: string;
}

export type ArtworkItemRef = Pick<ArtworkItem, 'id' | 'type'>;

export function getArtworkItemKey({ id, type }: ArtworkItemRef) {
  return `${type}:${id}`;
}

export function isArtworkFolderItem(item: ArtworkItem) {
  return item.type === 'FOLDER';
}
