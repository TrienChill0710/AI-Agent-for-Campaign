'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchShopPlugins } from '@/lib/services/runtimePlugin.service';

export const PLUGINS_QUERY_KEY = ['plugins'] as const;

/** The shop's plugins, each at its newest version. */
export function usePlugins() {
  return useQuery({ queryKey: PLUGINS_QUERY_KEY, queryFn: fetchShopPlugins });
}
