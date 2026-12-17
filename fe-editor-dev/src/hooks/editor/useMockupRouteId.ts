'use client';

import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';

export function useMockupRouteId(routeMockupId?: string): number | null {
  const searchParams = useSearchParams();
  const requestedMockupId = routeMockupId ?? searchParams.get('id') ?? searchParams.get('mockupId');
  return useMemo(() => {
    if (!requestedMockupId) return null;
    const parsed = Number.parseInt(requestedMockupId, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [requestedMockupId]);
}
