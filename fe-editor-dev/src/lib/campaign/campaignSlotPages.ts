import { parsePlacementSlotKey } from '@makeit-pod/core/placement/model/binding';
import type { CampaignArtworkPage, CampaignSlotPages } from '@/types/campaign.types';

export const NO_SLOT_PAGES: CampaignSlotPages = {};
export const NO_ARTWORK_PAGES: CampaignArtworkPage[] = [];

export const toCampaignArtworkPages = (
  pages: readonly CampaignArtworkPage[] | null | undefined,
): CampaignArtworkPage[] =>
  [...(pages ?? [])]
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
    .map(({ id, name, sortOrder }) => ({ id, name, sortOrder }));

export const firstArtworkPageId = (pages: readonly CampaignArtworkPage[]): number | null =>
  pages[0]?.id ?? null;

export function pageIdsUsedOnMockup(
  pageIds: CampaignSlotPages,
  mockupId: string,
  exceptSlotKey?: string,
  mockupSlotKeys?: ReadonlySet<string>,
): Set<number> {
  const used = new Set<number>();
  for (const [slotKey, pageId] of Object.entries(pageIds)) {
    if (mockupSlotKeys && !mockupSlotKeys.has(slotKey)) continue;
    if (slotKey !== exceptSlotKey && parsePlacementSlotKey(slotKey)?.mockupId === mockupId) {
      used.add(pageId);
    }
  }
  return used;
}

export function staleSlotKeys(
  pageIds: CampaignSlotPages,
  slotKeysByMockup: Readonly<Record<string, ReadonlySet<string> | undefined>>,
  pages: readonly CampaignArtworkPage[],
): string[] {
  return Object.entries(pageIds).flatMap(([slotKey, pageId]) => {
    const mockupId = parsePlacementSlotKey(slotKey)?.mockupId;
    const slotKeys = mockupId === undefined ? undefined : slotKeysByMockup[mockupId];
    const unknownPage = pages.length > 0 && !pages.some((page) => page.id === pageId);
    return unknownPage || (slotKeys && !slotKeys.has(slotKey)) ? [slotKey] : [];
  });
}

export type CampaignSlotArtwork<T> = Readonly<Record<string, T | null | undefined>>;

export const slotArtworkOf = <T>(
  bySlot: CampaignSlotArtwork<T> | undefined,
  slotKey: string,
  fallback: T | undefined,
): T | null | undefined => (bySlot && slotKey in bySlot ? bySlot[slotKey] : fallback);

export function otherArtworkPageIds(
  pageIds: CampaignSlotPages,
  pages: readonly CampaignArtworkPage[],
): number[] {
  const firstPageId = firstArtworkPageId(pages);
  const used = new Set(Object.values(pageIds));
  return pages.flatMap(({ id }) => (id !== firstPageId && used.has(id) ? [id] : []));
}

export function slotArtworkByPage<T>(
  pageIds: CampaignSlotPages,
  pages: readonly CampaignArtworkPage[],
  firstPage: T | undefined,
  otherPages: Readonly<Record<number, T | null | undefined>>,
): Record<string, T | null | undefined> {
  const firstPageId = firstArtworkPageId(pages);
  const bySlot: Record<string, T | null | undefined> = {};
  for (const [slotKey, pageId] of Object.entries(pageIds)) {
    if (pageId === firstPageId) bySlot[slotKey] = firstPage;
    else bySlot[slotKey] = pages.some((page) => page.id === pageId) ? otherPages[pageId] : null;
  }
  return bySlot;
}

export function slotArtworkPending(pageIds: CampaignSlotPages): Record<string, undefined> {
  const bySlot: Record<string, undefined> = {};
  for (const slotKey of Object.keys(pageIds)) bySlot[slotKey] = undefined;
  return bySlot;
}
