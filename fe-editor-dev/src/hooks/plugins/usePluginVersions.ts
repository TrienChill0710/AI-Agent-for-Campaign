'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchPluginVersions } from '@/lib/services/runtimePlugin.service';
import { PLUGINS_QUERY_KEY } from './usePlugins';

export const pluginVersionsQueryKey = (pluginId: string) => [
  ...PLUGINS_QUERY_KEY,
  'versions',
  pluginId,
];

/** Every version of `pluginId`, newest first; idle while `pluginId` is null. */
export function usePluginVersions(pluginId: string | null) {
  return useQuery({
    queryKey: pluginVersionsQueryKey(pluginId ?? ''),
    queryFn: () => fetchPluginVersions(pluginId as string),
    enabled: pluginId !== null,
  });
}
