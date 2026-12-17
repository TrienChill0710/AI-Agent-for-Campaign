import type { ShopPluginVersion } from '@/lib/services/runtimePlugin.service';

const KB = 1024;
const MB = 1024 * KB;

/** The plugin's display name from its manifest, or its id when the manifest has none. */
export const pluginName = (entry: ShopPluginVersion): string => {
  const { name } = entry.manifest;
  return typeof name === 'string' && name.trim() ? name : entry.pluginId;
};

export const formatBundleSize = (bytes: number): string => {
  if (bytes < KB) return `${bytes} B`;
  if (bytes < MB) return `${Math.round(bytes / KB)} KB`;
  return `${(bytes / MB).toFixed(1)} MB`;
};
