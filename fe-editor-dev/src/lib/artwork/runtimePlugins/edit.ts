import type { RuntimeLayerKind } from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import type { JsonObject } from '@makeit-pod/core/artwork/plugin/runtime/json';
import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { propsProblems } from '@makeit-pod/core/artwork/plugin/runtime/propsSchema';

/**
 * How the panel edits a runtime plugin layer. The panel is built from the current version's
 * schema, so a layer pinning an older version is shown as `upgrade` would make it (its
 * props through the current bundle's `migrate`), but stays pinned until the seller changes
 * something: only then is it moved to the current version. Opening, saving, moving or
 * resizing a layer never changes its version, so the print stays as it was.
 */

export type RuntimeLayerEdit =
  | { ok: true; layer: ArtworkRuntimePluginLayer }
  | { ok: false; error: string };

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * `layer` at the current version, for the panel to show; the layer itself is not changed.
 * Fails for a layer the editor cannot edit (a newer version, another bundle of the current
 * version, or a `migrate` that throws or returns props the schema refuses).
 */
export function editableRuntimeLayer(
  kind: RuntimeLayerKind,
  layer: ArtworkRuntimePluginLayer,
): RuntimeLayerEdit {
  try {
    return { ok: true, layer: kind.upgrade(layer) };
  } catch (error) {
    return { ok: false, error: messageOf(error) };
  }
}

/**
 * `layer` with `props` from the panel, moved to the current version first when it pins an
 * older one. Fails, leaving the layer as it is, when the props do not match the current
 * schema (the error names the field).
 */
export function editRuntimeLayerProps(
  kind: RuntimeLayerKind,
  layer: ArtworkRuntimePluginLayer,
  props: JsonObject,
): RuntimeLayerEdit {
  const problems = propsProblems(kind.current.propsSchema, props);
  if (problems.length > 0) return { ok: false, error: problems[0] ?? 'Invalid value' };
  try {
    return { ok: true, layer: kind.withProps(kind.upgrade(layer), props) };
  } catch (error) {
    return { ok: false, error: messageOf(error) };
  }
}
