'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { campaignControllerGenerateScenarioDraftsOptions } from '@/lib/api/@tanstack/react-query.gen';
import { scenarioFromDraft } from '@/lib/campaign/campaignOptionSets';
import type { OptionScenario } from '@/types/campaign.types';

const EMPTY_SCENARIOS: OptionScenario[] = [];

export function useCampaignScenarioDrafts(campaignId: number | null, enabled: boolean) {
  const isActive = enabled && campaignId != null;
  const { data, isLoading, error } = useQuery({
    ...campaignControllerGenerateScenarioDraftsOptions({ path: { campaignId: campaignId ?? 0 } }),
    enabled: isActive,
    staleTime: 0,
    retry: false,
  });

  const scenarios = useMemo(() => data?.data.map(scenarioFromDraft) ?? EMPTY_SCENARIOS, [data]);

  return { scenarios, isLoading: isActive && isLoading, error };
}
