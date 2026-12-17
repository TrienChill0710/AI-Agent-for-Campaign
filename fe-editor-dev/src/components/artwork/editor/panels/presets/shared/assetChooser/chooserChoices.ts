import type { AssetPanelConfig } from '@/components/artwork/editor/panels/presets/shared/assetChooser/types';
import type { LibraryAssetChoice } from '@/hooks/artwork/editor/useLibraryAssetItems';
import { normalizeHex } from '@/lib/editor/color';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';
import { isSingleColorVector } from '@/utils/libraryAsset.util';
import type { NamedRef } from '@makeit-pod/core/personalization/library';

export const CHOOSER_PAGE_SIZE = 20;

type MediaRef = { fileUrl: string };

export type ChooserLibrary = {
  id: number;
  name: string;
  previewItems: MediaRef[];
  colorCodes?: string[][];
};

export type ChooserCollection = { id: number; name: string; libraryId: number };

export type ChooserSearchItem = {
  id: number;
  name: string;
  libraryId?: number;
  libraryName: string;
  collectionId: number;
  collectionName: string;
  media?: MediaRef | null;
  metadata?: Record<string, unknown> | null;
};

export type CollectionSection = {
  id: number;
  name: string;
  items: LibraryAssetChoice[];
  isLoading: boolean;
  isError?: boolean;
};

const searchItemFill = (item: ChooserSearchItem): ArtworkColor | undefined => {
  const metadata = item.metadata ?? {};
  for (const raw of [metadata.solidHex, metadata.hex, item.name]) {
    const hex = typeof raw === 'string' ? normalizeHex(raw.trim()) : null;
    if (hex) {
      const alpha = typeof metadata.solidOpacity === 'number' ? metadata.solidOpacity : 100;
      return { hex, alpha };
    }
  }
  return undefined;
};

export const toSearchChoice = (
  item: ChooserSearchItem,
  assetType: AssetPanelConfig['assetType'],
): LibraryAssetChoice => ({
  id: item.id,
  name: item.name,
  src: item.media?.fileUrl ?? '',
  isMonochrome: isSingleColorVector(item),
  fill: assetType === 'color' ? searchItemFill(item) : undefined,
  libraryId: item.libraryId,
  libraryName: item.libraryName,
  collectionId: item.collectionId,
  collectionName: item.collectionName,
});

export const previewUrls = (previews: MediaRef[]) => previews.map((media) => media.fileUrl);

export const libraryPalettes = (library: ChooserLibrary): string[][] | undefined => {
  const palettes = (library.colorCodes ?? []).filter((colors) => colors.length > 0);
  if (palettes.length) return palettes;
  const previews = previewUrls(library.previewItems);
  return previews.length ? [previews] : undefined;
};

export const groupItemsByCollection = (
  items: ChooserSearchItem[],
  assetType: AssetPanelConfig['assetType'],
): CollectionSection[] => {
  const sections = new Map<number, CollectionSection>();
  for (const item of items) {
    const section = sections.get(item.collectionId) ?? {
      id: item.collectionId,
      name: item.collectionName,
      items: [],
      isLoading: false,
    };
    section.items.push(toSearchChoice(item, assetType));
    sections.set(item.collectionId, section);
  }
  return [...sections.values()];
};

export const toStripSections = (
  entries: NamedRef[],
  byCollection: Map<number, { items: LibraryAssetChoice[]; isLoading: boolean; isError?: boolean }>,
): CollectionSection[] =>
  entries.map((entry) => {
    const data = byCollection.get(entry.id);
    return {
      id: entry.id,
      name: entry.name,
      items: data?.items ?? [],
      isLoading: data?.isLoading ?? true,
      isError: data?.isError ?? false,
    };
  });

export const hasStripItems = (section: CollectionSection) =>
  section.isLoading || section.items.length > 0;
