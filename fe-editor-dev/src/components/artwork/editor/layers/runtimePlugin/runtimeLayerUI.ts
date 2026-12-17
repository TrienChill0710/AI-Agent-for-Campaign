'use client';

import type { RuntimeLayerKind } from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { Puzzle } from 'lucide-react';
import type {
  ArtworkLayerUI,
  LayerInsertPlacement,
} from '@/components/artwork/editor/layers/layerUI';
import { runtimePluginIconUrl } from '@/lib/artwork/runtimePlugins/registry';
import RuntimePluginCanvasItem from './RuntimePluginCanvasItem';
import { RuntimePluginBuyerPreviewPanel } from './panel/RuntimePluginPersonalize';
import RuntimePluginPropertyPanel from './panel/RuntimePluginPropertyPanel';

export type RuntimeLayerUI = ArtworkLayerUI<`plugin:${string}`>;

const uiByKind = new WeakMap<RuntimeLayerKind, RuntimeLayerUI>();

/** The plugin's toolbar icon, as the registry serves it (an SVG sanitised on upload). */
function iconUrl(kind: RuntimeLayerKind): string | undefined {
  const { id, version, bundle } = kind.current;
  return runtimePluginIconUrl({ id, version, sha256: bundle.sha256 }) ?? undefined;
}

/**
 * A new layer at the manifest's default size, shrunk (shape kept) to fit the placement the
 * editor picked, and centred in it.
 */
function createInPlacement(
  kind: RuntimeLayerKind,
  placement: LayerInsertPlacement,
): ArtworkRuntimePluginLayer {
  const { width, height } = kind.current.defaultSize;
  const scale = Math.min(1, placement.width / width, placement.height / height);
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  const layer = kind.createLayer({
    x: Math.round(placement.x + (placement.width - w) / 2),
    y: Math.round(placement.y + (placement.height - h) / 2),
    zCoordinate: 0,
  });
  return { ...layer, width: w, height: h };
}

/**
 * The editor half of a runtime plugin kind: one UI shared by every runtime kind, named from
 * the kind's manifest. Core's bridge kind is the data half. Made once per kind object.
 */
export function runtimeLayerUIOf(kind: RuntimeLayerKind): RuntimeLayerUI {
  const known = uiByKind.get(kind);
  if (known) return known;
  const ui: RuntimeLayerUI = {
    kind: kind.kind,
    label: kind.current.name,
    icon: Puzzle,
    CanvasItem: RuntimePluginCanvasItem,
    PropertyPanel: RuntimePluginPropertyPanel,
    // Personalize mode opens only on a layer whose plugin says buyers may change it.
    personalize: { BuyerPreview: RuntimePluginBuyerPreviewPanel },
    insert: {
      group: 'element',
      card: {
        bgColor: '#f4f4f5',
        iconBgColor: '#e4e4e7',
        textColor: '#52525b',
        illustration: iconUrl(kind),
      },
      create: (_board, placement) => createInPlacement(kind, placement),
    },
  };
  uiByKind.set(kind, ui);
  return ui;
}
