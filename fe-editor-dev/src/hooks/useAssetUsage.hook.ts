'use client';

import type { AssetUsageItem } from '@/components/modal/AssetUsagePanel';

export type AssetUsageKind = 'library' | 'collection' | 'clipart';

export interface AssetUsage {
  items: AssetUsageItem[];
  total: number;
  isLoading: boolean;
}

export function useAssetUsage(_kind: AssetUsageKind, _id: number | string): AssetUsage {
  return { items: [], total: 0, isLoading: false };
}

export function useAssetUsageMany(_kind: AssetUsageKind, _ids: (number | string)[]): AssetUsage {
  return { items: [], total: 0, isLoading: false };
}

export const USAGE_LEAD: Record<AssetUsageKind, string> = {
  library: 'This library has been used in',
  collection: 'This collection has been used in',
  clipart: 'This clipart has been used in',
};

export const USAGE_LEAD_MANY: Record<AssetUsageKind, string> = {
  library: 'These libraries have been used in',
  collection: 'These collections have been used in',
  clipart: 'These cliparts have been used in',
};
