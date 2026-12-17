import type { ArtworkUnknownKindLayer } from '@makeit-pod/core/artwork/model/layout';
import toast from '@/components/system/Toast/Toast';
import {
  RUNTIME_PLUGIN_API_TYPE,
  RUNTIME_PLUGIN_ID_KEY,
  RUNTIME_PLUGIN_VERSION_KEY,
} from '@makeit-pod/core/artwork/plugin/runtime/protocol';

/**
 * Runtime plugin layers the editor could not read: their plugin version is missing (not
 * published, not loaded) or its bundle is not the pinned sha256. Core keeps them as unknown
 * kinds, saved back unchanged and left out of every bake; the seller is told.
 */

export interface UnreadableRuntimeLayer {
  layerId: string;
  pluginId: string;
  version: string;
}

type Node = { type?: unknown; id?: unknown; raw?: unknown; layers?: unknown };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** The saved runtime plugin layer behind an unknown kind layer, or null for another. */
function unreadable(layer: Node): UnreadableRuntimeLayer | null {
  if (layer.type !== 'UNKNOWN_KIND' || !isRecord(layer.raw)) return null;
  const { type, config } = layer.raw;
  if (type !== RUNTIME_PLUGIN_API_TYPE || !isRecord(config)) return null;
  const pluginId = config[RUNTIME_PLUGIN_ID_KEY];
  const version = config[RUNTIME_PLUGIN_VERSION_KEY];
  return {
    layerId: String(layer.id),
    pluginId: typeof pluginId === 'string' ? pluginId : 'unknown plugin',
    version: typeof version === 'string' ? version : '?',
  };
}

/** `layer` as an unreadable runtime plugin layer (with the layer itself), or null. */
export function unreadableRuntimeLayerOf(
  layer: unknown,
): (UnreadableRuntimeLayer & { layer: ArtworkUnknownKindLayer }) | null {
  if (!isRecord(layer)) return null;
  const found = unreadable(layer as Node);
  return found ? { ...found, layer: layer as unknown as ArtworkUnknownKindLayer } : null;
}

function collect(layers: unknown, out: UnreadableRuntimeLayer[], depth: number): void {
  if (!Array.isArray(layers) || depth > 32) return;
  for (const layer of layers) {
    if (!isRecord(layer)) continue;
    const found = unreadable(layer as Node);
    if (found) out.push(found);
    collect(layer.layers, out, depth + 1);
  }
}

/** Every unreadable runtime plugin layer of an editor document, objects' children included. */
export function unreadableRuntimeLayers(document: {
  pages: readonly { layoutItems: readonly { layers?: unknown }[] }[];
}): UnreadableRuntimeLayer[] {
  const out: UnreadableRuntimeLayer[] = [];
  for (const page of document.pages) {
    for (const layout of page.layoutItems) collect(layout.layers, out, 0);
  }
  return out;
}

/** The message for `layers`, or null when there are none. */
export function unreadableRuntimeLayersNotice(
  layers: readonly UnreadableRuntimeLayer[],
): { title: string; description: string } | null {
  if (layers.length === 0) return null;
  const versions = [...new Set(layers.map((layer) => `${layer.pluginId} ${layer.version}`))];
  const list =
    versions.length === 1
      ? versions[0]
      : `${versions.slice(0, -1).join(', ')} and ${versions.at(-1)}`;
  return {
    title: `${layers.length} ${layers.length === 1 ? 'layer' : 'layers'} can't be displayed`,
    description: `${list} ${versions.length === 1 ? 'is' : 'are'} not available. These layers are kept unchanged when you save.`,
  };
}

/** Tells the seller about the unreadable runtime plugin layers of `document`, if any. */
export function notifyUnreadableRuntimeLayers(
  document: Parameters<typeof unreadableRuntimeLayers>[0] | null | undefined,
): void {
  if (!document) return;
  const notice = unreadableRuntimeLayersNotice(unreadableRuntimeLayers(document));
  if (notice) toast.warn(notice.title, notice.description);
}
