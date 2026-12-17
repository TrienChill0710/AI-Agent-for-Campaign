import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { getPreviewValue } from '@makeit-pod/core/personalization/resolve';
import type { OptionPreviewValues } from '@makeit-pod/core/personalization/preview';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { optionsOfPage } from './campaignPageOrder';

type PageRef = { id: number };

export const isLayoutOption = (option: Pick<CampaignOption, 'sourceBinding'>): boolean =>
  option.sourceBinding?.kind === 'ARTWORK_LAYOUTS';

export function selectedLayoutIdOf(
  options: readonly CampaignOption[],
  values: OptionPreviewValues,
  pageId: number,
  pages: readonly PageRef[],
): number | null {
  const layoutOption = optionsOfPage(options, pageId, pages).find(isLayoutOption);
  if (!layoutOption) return null;
  const { valueId } = getPreviewValue(layoutOption, values);
  return layoutOption.settings.values.find((value) => value.id === valueId)?.sourceLayoutId ?? null;
}

export const boardOfLayout = (
  boards: readonly ArtworkLayoutItem[],
  layoutId: number | null,
): ArtworkLayoutItem | null =>
  layoutId == null ? null : (boards.find((board) => board.id === String(layoutId)) ?? null);

export function withBoardLayoutValue(
  pageOptions: readonly CampaignOption[],
  values: OptionPreviewValues,
  boardId: string,
): OptionPreviewValues {
  const layoutOption = pageOptions.find(isLayoutOption);
  const boardValue = layoutOption?.settings.values.find(
    (value) => String(value.sourceLayoutId) === boardId,
  );
  if (!layoutOption || !boardValue) return values;
  if (getPreviewValue(layoutOption, values).valueId === boardValue.id) return values;
  return { ...values, [layoutOption.id]: { ...values[layoutOption.id], valueId: boardValue.id } };
}
