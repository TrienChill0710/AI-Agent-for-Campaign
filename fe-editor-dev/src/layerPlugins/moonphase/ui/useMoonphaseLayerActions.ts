'use client';

import { useSelectedLayerApply } from '@/hooks/artwork/editor/useSelectedLayerApply';

export function useMoonphaseLayerActions() {
  return useSelectedLayerApply('moonphase');
}
