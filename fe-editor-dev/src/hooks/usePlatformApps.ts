'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { platformAppLaunchControllerFindLaunchableOptions } from '@/lib/api/@tanstack/react-query.gen';
import type { LaunchablePlatformAppResponseDto } from '@/lib/api/types.gen';

const NO_APPS: ReadonlyArray<LaunchablePlatformAppResponseDto> = [];

/**
 * Partner apps (e.g. Upsell) the current shop can open from the sidebar:
 * GET /platform-apps returns only active apps with a launch redirect URI.
 * Empty while loading or on error, so the sidebar simply shows no app items.
 * Fiora is left out: it is linked and opened from Setting → Integration only (spec P05 §1, §4).
 */
export function usePlatformApps(): ReadonlyArray<LaunchablePlatformAppResponseDto> {
  const { data } = useQuery({
    ...platformAppLaunchControllerFindLaunchableOptions(),
    // Registered apps change rarely (admin action), no need to refetch often.
    staleTime: 10 * 60_000,
  });

  const apps = data?.data;
  return useMemo(() => apps?.filter((app) => !app.isFiora) ?? NO_APPS, [apps]);
}
