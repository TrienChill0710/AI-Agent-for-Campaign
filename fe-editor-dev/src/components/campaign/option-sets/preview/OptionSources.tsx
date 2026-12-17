'use client';

import { createContext, type ReactNode, useContext, useMemo } from 'react';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import type { ArtworkPreviewPage } from '@/hooks/campaign/useArtworkPreviewSources';
import type { DesignElementSource } from '@/lib/personalization/designElements';

const NO_SOURCES: ReadonlyMap<string, DesignElementSource> = new Map();
const OptionSourcesContext = createContext(NO_SOURCES);

/** The artwork elements options can come from, by element id (first page that has one). */
export function OptionSourcesProvider({
  pages,
  children,
}: {
  pages: readonly ArtworkPreviewPage[];
  children: ReactNode;
}) {
  const sources = useMemo(() => {
    const byId = new Map<string, DesignElementSource>();
    for (const page of pages) {
      for (const source of page.sources) {
        if (!byId.has(source.id)) byId.set(source.id, source);
      }
    }
    return byId;
  }, [pages]);
  return <OptionSourcesContext.Provider value={sources}>{children}</OptionSourcesContext.Provider>;
}

/** The element `option` comes from; null for a custom option or an element not in the artwork. */
export function useOptionSource(
  option: Pick<CampaignOption, 'sourceElementId'>,
): DesignElementSource | null {
  const sources = useContext(OptionSourcesContext);
  return option.sourceElementId ? (sources.get(option.sourceElementId) ?? null) : null;
}
