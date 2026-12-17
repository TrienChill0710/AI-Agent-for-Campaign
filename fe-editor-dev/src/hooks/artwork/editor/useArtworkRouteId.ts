'use client';

import { useParams } from 'next/navigation';

export function useArtworkRouteId(): number | null {
  const { id } = useParams<{ id?: string }>();
  if (!id) return null;
  const parsed = Number.parseInt(id, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
