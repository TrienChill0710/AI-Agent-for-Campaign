'use client';

import { getAvailableWeightOptions } from '@/constants/artwork.constants';
import { useFontRegistryStore } from '@/stores/artwork/fontRegistryStore';

export function useFontWeightOptions(family: string) {
  useFontRegistryStore((state) => state.entries[family]);
  return getAvailableWeightOptions(family);
}
