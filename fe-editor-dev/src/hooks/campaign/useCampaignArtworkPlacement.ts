'use client';

import pick from 'lodash/pick';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  alignArtworkTransform,
  clampArtworkTransform,
} from '@makeit-pod/core/placement/artworkPlacement';
import { isSlotOfMockup } from '@makeit-pod/core/placement/model/binding';
import type {
  CampaignArtworkBounds,
  CampaignArtworkPlacementRatio,
  CampaignArtworkTransform,
  CampaignArtworkTransforms,
} from '@makeit-pod/core/placement/model/placement';
import { resolveApplyToAll } from '@makeit-pod/core/placement/resolve';
import type { AlignmentType } from '@makeit-pod/core/shared/geometry/alignment';
import { NO_SLOT_PAGES } from '@/lib/campaign/campaignSlotPages';
import type { CampaignSlotPages } from '@/types/campaign.types';

const EMPTY_TRANSFORMS: CampaignArtworkTransforms = {};

export interface CampaignPlacementSnapshot {
  pageIds: CampaignSlotPages;
  transforms: CampaignArtworkTransforms;
  sharedRatio: CampaignArtworkPlacementRatio | null;
  lockAspectRatio: boolean;
}

const omitMatching = <T>(record: Record<string, T>, matches: (key: string) => boolean) => {
  const next: Record<string, T> = {};
  let changed = false;
  for (const [key, value] of Object.entries(record)) {
    if (matches(key)) changed = true;
    else next[key] = value;
  }
  return changed ? next : record;
};

type CampaignPlacementInitial = Partial<CampaignPlacementSnapshot>;

export function useCampaignArtworkPlacement(initial?: CampaignPlacementInitial | null) {
  const [pageIds, setPageIds] = useState<CampaignSlotPages>(initial?.pageIds ?? NO_SLOT_PAGES);
  const [transforms, setTransforms] = useState<CampaignArtworkTransforms>(
    initial?.transforms ?? EMPTY_TRANSFORMS,
  );
  const [sharedRatio, setSharedRatio] = useState<CampaignArtworkPlacementRatio | null>(
    initial?.sharedRatio ?? null,
  );
  const [lockAspectRatio, setLockAspectRatio] = useState(initial?.lockAspectRatio ?? true);
  const transformsRef = useRef(transforms);
  const pageIdsRef = useRef(pageIds);

  useEffect(() => {
    transformsRef.current = transforms;
    pageIdsRef.current = pageIds;
  }, [transforms, pageIds]);

  const reset = useCallback((next?: CampaignPlacementInitial | null) => {
    setPageIds(next?.pageIds ?? NO_SLOT_PAGES);
    setTransforms(next?.transforms ?? EMPTY_TRANSFORMS);
    setSharedRatio(next?.sharedRatio ?? null);
    setLockAspectRatio(next?.lockAspectRatio ?? true);
  }, []);

  const clearSlots = useCallback(() => {
    setPageIds(NO_SLOT_PAGES);
    setTransforms(EMPTY_TRANSFORMS);
    setSharedRatio(null);
  }, []);

  const dropMockup = useCallback((mockupId: string) => {
    const matches = (slotKey: string) => isSlotOfMockup(slotKey, mockupId);
    setPageIds((prev) => omitMatching(prev, matches));
    setTransforms((prev) => omitMatching(prev, matches));
  }, []);

  const setSlotPage = useCallback((slotKey: string, pageId: number | null) => {
    setPageIds((prev) => {
      if (pageId == null) return omitMatching(prev, (key) => key === slotKey);
      return prev[slotKey] === pageId ? prev : { ...prev, [slotKey]: pageId };
    });
    if (pageId == null) setTransforms((prev) => omitMatching(prev, (key) => key === slotKey));
  }, []);

  const setTransform = useCallback((slotKey: string, next: CampaignArtworkTransform) => {
    setTransforms((prev) => ({ ...prev, [slotKey]: next }));
  }, []);

  const initializeTransform = useCallback((slotKey: string, next: CampaignArtworkTransform) => {
    setTransforms((prev) => (prev[slotKey] ? prev : { ...prev, [slotKey]: next }));
  }, []);

  const applyTransformToAllSlots = useCallback(
    (sourceSlotKey: string, boundsBySlot: Readonly<Record<string, CampaignArtworkBounds>>) => {
      const source = transformsRef.current[sourceSlotKey];
      if (!source) return false;

      const placedBounds = pick(boundsBySlot, Object.keys(pageIdsRef.current));
      const result = resolveApplyToAll(sourceSlotKey, source, placedBounds);
      if (!result) return false;

      setSharedRatio(result.ratio);
      setTransforms((prev) => ({ ...prev, ...result.transforms }));
      return true;
    },
    [],
  );

  const alignTransform = useCallback(
    (slotKey: string, alignment: AlignmentType, bounds: CampaignArtworkBounds) => {
      setTransforms((prev) => {
        const current = prev[slotKey];
        if (!current) return prev;
        return {
          ...prev,
          [slotKey]: clampArtworkTransform(
            alignArtworkTransform(current, bounds, alignment),
            bounds,
          ),
        };
      });
    },
    [],
  );

  return {
    pageIds,
    transforms,
    sharedRatio,
    lockAspectRatio,
    reset,
    clearSlots,
    dropMockup,
    setSlotPage,
    setTransform,
    setLockAspectRatio,
    initializeTransform,
    alignTransform,
    applyTransformToAllSlots,
  };
}

export type CampaignArtworkPlacement = ReturnType<typeof useCampaignArtworkPlacement>;
