'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ARTWORK_ONBOARDING_STORAGE_KEY } from '@/constants/editor.constants';
import { createToolOnboardingSeen } from '@/hooks/artwork/editor/toolOnboardingSeen';
import {
  fetchSharedLayerOnboardingSeen,
  markSharedLayerOnboardingSeen,
} from '@/lib/artwork/sharedLayerOnboardingApi';
import { useSharedLayerOnboardingStore } from '@/stores/sharedLayerOnboardingStore';

export const SHARED_LAYER_ONBOARDING_QUERY_KEY = ['artwork', 'onboarding', 'layout'] as const;

const CREATED_TOOLTIP_FLAG = 'created';
const onboardingSeen = createToolOnboardingSeen(ARTWORK_ONBOARDING_STORAGE_KEY, 'sharedLayer');

export function useSharedLayerOnboarding() {
  const queryClient = useQueryClient();
  const { data: seen } = useQuery({
    queryKey: SHARED_LAYER_ONBOARDING_QUERY_KEY,
    queryFn: fetchSharedLayerOnboardingSeen,
    staleTime: Infinity,
    retry: false,
  });
  const isPanelOpen = useSharedLayerOnboardingStore((state) => state.isPanelOpen);
  const hoverRequestCount = useSharedLayerOnboardingStore((state) => state.hoverRequestCount);
  const createdTooltip = useSharedLayerOnboardingStore((state) => state.createdTooltip);
  const [hiddenForSession, setHiddenForSession] = useState(false);
  const handledHoverRef = useRef(hoverRequestCount);

  useEffect(() => {
    if (hoverRequestCount === handledHoverRef.current) return;
    handledHoverRef.current = hoverRequestCount;
    if (seen !== false || hiddenForSession) return;
    useSharedLayerOnboardingStore.getState().openPanel();
  }, [hoverRequestCount, seen, hiddenForSession]);

  const gotIt = useCallback(() => {
    useSharedLayerOnboardingStore.getState().closePanel();
    if (queryClient.getQueryData(SHARED_LAYER_ONBOARDING_QUERY_KEY) === true) return;
    queryClient.setQueryData(SHARED_LAYER_ONBOARDING_QUERY_KEY, true);
    void markSharedLayerOnboardingSeen().catch(() => {
      queryClient.setQueryData(SHARED_LAYER_ONBOARDING_QUERY_KEY, false);
    });
  }, [queryClient]);

  const dismissForSession = useCallback(() => {
    useSharedLayerOnboardingStore.getState().closePanel();
    setHiddenForSession(true);
  }, []);

  const onFirstShare = useCallback((layoutId: string, layerId: string) => {
    if (onboardingSeen.hasSeen(CREATED_TOOLTIP_FLAG)) return;
    useSharedLayerOnboardingStore.getState().setCreatedTooltip({ layoutId, layerId });
  }, []);

  const dismissCreatedTooltip = useCallback(() => {
    onboardingSeen.markSeen(CREATED_TOOLTIP_FLAG);
    useSharedLayerOnboardingStore.getState().setCreatedTooltip(null);
  }, []);

  return {
    isPanelOpen,
    gotIt,
    dismissForSession,
    createdTooltip,
    onFirstShare,
    dismissCreatedTooltip,
  };
}
