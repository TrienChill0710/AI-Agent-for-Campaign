'use client';

import { useMemo } from 'react';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';

export function useSelectedArtworkTextLayers(): ArtworkTextLayer[] {
  const { commonKind, layers } = useArtworkPropertySelection();
  return useMemo(
    () => (commonKind === 'text' ? (layers as ArtworkTextLayer[]) : []),
    [commonKind, layers],
  );
}
