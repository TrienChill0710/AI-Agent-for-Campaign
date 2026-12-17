'use client';

import { createContext, type ReactNode, useContext, useMemo } from 'react';
import type { CampaignOption, OptionValue } from '@makeit-pod/core/personalization/options/types';
import type { ArtworkPreviewPage } from '@/hooks/campaign/useArtworkPreviewSources';
import { useLayoutThumbnails } from '@/hooks/campaign/useLayoutThumbnails';
import { isLayoutOption } from '@/lib/campaign/campaignPageLayout';

const NO_THUMBNAILS: Readonly<Record<string, string>> = {};
const LayoutThumbnailsContext = createContext(NO_THUMBNAILS);

interface LayoutTileThumbnailsProviderProps {
  pages: readonly ArtworkPreviewPage[];
  options: readonly CampaignOption[];
  children: ReactNode;
}

export function LayoutTileThumbnailsProvider({
  pages,
  options,
  children,
}: LayoutTileThumbnailsProviderProps) {
  const boards = useMemo(() => pages.flatMap((page) => page.boards), [pages]);
  const layoutIds = useMemo(() => {
    const ids = options.flatMap((option) =>
      isLayoutOption(option)
        ? option.settings.values.flatMap((value) =>
            value.sourceLayoutId != null && !value.thumbnail ? [String(value.sourceLayoutId)] : [],
          )
        : [],
    );
    return ids.length > 0 ? [...new Set(ids)] : null;
  }, [options]);
  const thumbnails = useLayoutThumbnails(boards, layoutIds);
  const byLayoutId = useMemo(
    () =>
      Object.fromEntries(
        thumbnails.flatMap((layout) => (layout.thumbnail ? [[layout.id, layout.thumbnail]] : [])),
      ),
    [thumbnails],
  );
  return (
    <LayoutThumbnailsContext.Provider value={byLayoutId}>
      {children}
    </LayoutThumbnailsContext.Provider>
  );
}

export function useValueThumbnail(value: Pick<OptionValue, 'thumbnail' | 'sourceLayoutId'>) {
  const byLayoutId = useContext(LayoutThumbnailsContext);
  // TODO(BE): remove when the scenario API returns layout thumbnails (thumbnailMediaId is hardcoded null in campaign-scenario-source.service)
  return (
    value.thumbnail ??
    (value.sourceLayoutId != null ? byLayoutId[String(value.sourceLayoutId)] : undefined)
  );
}
