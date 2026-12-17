'use client';

import type { SyncGroup } from '@/components/library/SyncModal';
import { MOCK_SYNC_GROUPS } from '@/mocks/sync';

export interface SyncCandidates {
  groups: SyncGroup[];
  isLoading: boolean;
}

export function useSyncCandidates(_libraryId: number | string): SyncCandidates {
  return { groups: MOCK_SYNC_GROUPS, isLoading: false };
}
