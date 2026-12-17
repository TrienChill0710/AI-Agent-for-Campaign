'use client';

import type React from 'react';
import { memo } from 'react';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import ArtworkTransformSection from '@/components/artwork/editor/panels/shared/MultiTransformSection';
import StyleSection, { type StyleSectionVariant } from './StyleSection';
import ColorFillSection from './ColorFillSection';
import { SectionDivider } from '@/components/artwork/editor/panels/shared';
import { useSelectedArtworkTextLayers } from '@/hooks/artwork/editor/useSelectedArtworkTextLayers';
import { textWarpUI } from '@/components/artwork/editor/textWarpKinds';

function MultiDesignTab(): React.ReactElement {
  const textLayers = useSelectedArtworkTextLayers();

  const warpTypes = textLayers.map((layer) => layer.warp.type);

  // The narrowest style section any selected text allows: plain text the full one, a warp
  // the one its UI asks for (font-only when it says nothing).
  const getStyleVariant = (): StyleSectionVariant | null => {
    if (warpTypes.length === 0) return null;
    const variants = warpTypes.map((type) =>
      type === 'none' ? 'full' : (textWarpUI[type]?.panel?.style ?? 'font-only'),
    );
    if (variants.includes('font-only')) return 'font-only';
    if (variants.includes('typography')) return 'typography';
    return 'full';
  };

  const styleVariant = getStyleVariant();

  return (
    <>
      <ArtworkTransformSection />
      <AppearancesSection />
      {styleVariant !== null && (
        <>
          <SectionDivider />
          <StyleSection variant={styleVariant} directionMode='none' />
        </>
      )}
      <SectionDivider />
      <ColorFillSection />
    </>
  );
}

// The panel above re-renders on every layer edit; the tab follows its own subscriptions.
export default memo(MultiDesignTab);
