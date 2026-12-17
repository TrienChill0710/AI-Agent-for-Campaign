'use client';

import type { RuntimeLayerKind } from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import type { JsonObject } from '@makeit-pod/core/artwork/plugin/runtime/json';
import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { runtimePluginIdOf } from '@makeit-pod/core/artwork/plugin/runtime/protocol';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { useCallback, useMemo, useRef } from 'react';
import { useSelectedArtworkLayerOfKind } from '@/hooks/artwork/editor/useSelectedArtworkLayerOfKind';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { editableRuntimeLayer, editRuntimeLayerProps } from '@/lib/artwork/runtimePlugins/edit';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

type SelectedRuntimeLayer = ArtworkRuntimePluginLayer & ArtworkPersistedLayer;

/** The layer's props as the panel shows them (at the current version), or why it cannot. */
export type EditableRuntimeProps = { ok: true; props: JsonObject } | { ok: false; error: string };

/** The runtime kind of `layer`, when it is a layer of an installed runtime plugin. */
export function runtimeKindOfLayer(layer: unknown): RuntimeLayerKind | undefined {
  const definition = artworkLayerSet.forLayer(layer);
  return definition && runtimePluginIdOf(definition.kind) !== undefined
    ? (definition as unknown as RuntimeLayerKind)
    : undefined;
}

const isRuntimeLayer = (layer: unknown): layer is SelectedRuntimeLayer =>
  runtimeKindOfLayer(layer) !== undefined;

/**
 * The selected runtime plugin layer, its kind, its props as the panel shows them (at the
 * current version, see `editableRuntimeLayer`), and `applyProps`, which commits props from
 * the panel through `kind.withProps(kind.upgrade(layer))` and returns why it refused them.
 */
export function useSelectedRuntimeLayer() {
  const { selectedLayoutId, selectedLayer } = useSelectedArtworkLayerOfKind(isRuntimeLayer);
  const kind = selectedLayer ? runtimeKindOfLayer(selectedLayer) : undefined;
  const layerRef = useRef(selectedLayer);
  layerRef.current = selectedLayer;
  const plugin = selectedLayer?.plugin;
  const props = selectedLayer?.props;
  // `upgrade` may run the plugin's `migrate` in the sandbox: only when the pin or the props
  // change, never on a move (a drag writes the frame on every frame).
  // biome-ignore lint/correctness/useExhaustiveDependencies: the pin and props stand for the layer
  const editable = useMemo((): EditableRuntimeProps | null => {
    const layer = layerRef.current;
    if (!kind || !layer) return null;
    const upgraded = editableRuntimeLayer(kind, layer);
    return upgraded.ok ? { ok: true, props: upgraded.layer.props } : upgraded;
  }, [kind, plugin, props]);

  const applyProps = useCallback(
    (props: JsonObject): string | null => {
      if (!kind || !selectedLayer || !selectedLayoutId) return 'No layer is selected';
      const checked = editRuntimeLayerProps(kind, selectedLayer, props);
      if (!checked.ok) return checked.error;
      // Applied to the stored layer, so a move made meanwhile is kept.
      useArtworkEditorStore
        .getState()
        .updateLayer(selectedLayoutId, selectedLayer.id, (current: ArtworkRuntimePluginLayer) => {
          const edited = editRuntimeLayerProps(kind, current, props);
          return edited.ok ? edited.layer : current;
        });
      return null;
    },
    [kind, selectedLayer, selectedLayoutId],
  );

  return { layoutId: selectedLayoutId, layer: selectedLayer, kind, editable, applyProps };
}
