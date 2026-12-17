import { arrayMove } from '@dnd-kit/sortable';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import type { CampaignArtworkPage, DesignElement } from '@/types/campaign.types';

type PageRef = Pick<CampaignArtworkPage, 'id'>;

export const resolvePageId = (
  pageId: number | null | undefined,
  pages: readonly PageRef[],
): number | null =>
  pageId != null && pages.some((page) => page.id === pageId) ? pageId : (pages[0]?.id ?? null);

export const optionPageId = (
  option: Pick<CampaignOption, 'pageId'>,
  pages: readonly PageRef[],
): number | null => resolvePageId(option.pageId, pages);

export function derivePageOrder(
  options: readonly Pick<CampaignOption, 'pageId'>[],
  pages: readonly PageRef[],
): number[] {
  const base = pages.map((page) => page.id);
  const seen: number[] = [];
  for (const option of options) {
    const pageId = optionPageId(option, pages);
    if (pageId != null && !seen.includes(pageId)) seen.push(pageId);
  }
  const slots = base.flatMap((id, index) => (seen.includes(id) ? [index] : []));
  const order = [...base];
  slots.forEach((slot, index) => {
    order[slot] = seen[index];
  });
  return order;
}

export const mergePageOrder = (order: readonly number[], pages: readonly PageRef[]): number[] => [
  ...order.filter((id) => pages.some((page) => page.id === id)),
  ...pages.filter((page) => !order.includes(page.id)).map((page) => page.id),
];

export const reorderPageOrder = (order: readonly number[], from: number, to: number): number[] =>
  arrayMove([...order], from, to);

export function orderOptionsByPage(
  options: CampaignOption[],
  order: readonly number[],
  pages: readonly PageRef[],
): CampaignOption[] {
  if (pages.length < 2) return options;
  const rankOf = (option: CampaignOption) => {
    const pageId = optionPageId(option, pages);
    const rank = pageId == null ? -1 : order.indexOf(pageId);
    return rank < 0 ? order.length : rank;
  };
  return options
    .map((option, index) => ({ option, index, rank: rankOf(option) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ option }) => option);
}

export function optionsOfPage(
  options: readonly CampaignOption[],
  pageId: number | null,
  pages: readonly PageRef[],
): CampaignOption[] {
  if (pages.length < 2) return [...options];
  return options.filter((option) => optionPageId(option, pages) === pageId);
}

export const designElementKey = (pageId: number | null, elementId: string): string =>
  `${pageId ?? ''}:${elementId}`;

const sourceVariantOf = (option: Pick<CampaignOption, 'capability' | 'sourceBinding'>): string =>
  option.sourceBinding?.capability ?? option.capability ?? option.sourceBinding?.facet ?? '';

export const designElementRowKey = (element: DesignElement): string =>
  element.draftOption?.id ?? `${element.pageId ?? ''}:${element.id}`;

export function availableDesignElements(
  elements: readonly DesignElement[],
  options: readonly CampaignOption[],
  pages: readonly PageRef[],
): DesignElement[] {
  const added = new Set<string>();
  for (const option of options) {
    if (!option.sourceElementId) continue;
    const key = designElementKey(optionPageId(option, pages), option.sourceElementId);
    added.add(key);
    added.add(`${key}:${sourceVariantOf(option)}`);
  }
  const keyOf = (element: DesignElement) =>
    designElementKey(resolvePageId(element.pageId, pages), element.id);
  const counts = new Map<string, number>();
  for (const element of elements) counts.set(keyOf(element), (counts.get(keyOf(element)) ?? 0) + 1);
  return elements.filter((element) => {
    const key = keyOf(element);
    if ((counts.get(key) ?? 0) < 2 || !element.draftOption) return !added.has(key);
    return !added.has(`${key}:${sourceVariantOf(element.draftOption)}`);
  });
}
