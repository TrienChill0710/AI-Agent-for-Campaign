'use client';

import BrandLoader from '@/components/common/BrandLoader';
import { useMinimumLoading } from '@/hooks/useMinimumLoading';
import { useLoadingStore } from '@/stores/loadingStore';

export default function Loading() {
  const loading = useLoadingStore((s) => s.loading);

  const visible = useMinimumLoading(loading);

  return visible ? <BrandLoader /> : null;
}
