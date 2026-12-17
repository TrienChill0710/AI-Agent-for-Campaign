import type {
  LayerOptionType,
  PersonalizationFacet,
  PersonalizationValues,
} from '@makeit-pod/core/artwork/layers/personalization';
import type { RuntimeLayerKind } from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';

/**
 * Personalization of runtime plugin layers in the editor: what the plugin offers buyers
 * (its `personalization.options`), and the buyer preview, which applies typed texts and
 * uploaded photos through the plugin's `personalization.apply`, the same call the
 * storefront and the print make.
 */

export interface RuntimeBuyerOption {
  facet: PersonalizationFacet;
  type: LayerOptionType;
  label: string;
  /** The editor's buyer preview can simulate it: text and photo uploads. */
  previewable: boolean;
}

const TYPE_LABELS: Record<LayerOptionType, string> = {
  TEXT_INPUT: 'Text',
  IMAGE_UPLOAD: 'Photo upload',
  VECTOR_UPLOAD: 'Vector upload',
  IMAGE_SWATCH: 'Image choice',
  STAR_MAP_SEARCH: 'Location search',
  SONG_SEARCH: 'Song search',
};

/**
 * A vector upload is not previewed: a local SVG would need its media type, which the
 * session path (no file extension) does not carry.
 */
const PREVIEWABLE = new Set<LayerOptionType>(['TEXT_INPUT', 'IMAGE_UPLOAD']);

/** A photo the buyer picked: its session path (`sessionSourceAlias`) and natural size. */
export interface RuntimeBuyerPhoto {
  src: string;
  width: number;
  height: number;
}

/** What the buyer entered in the preview, by facet. */
export interface RuntimeBuyerValues {
  texts?: Partial<Record<PersonalizationFacet, string>>;
  images?: Partial<Record<PersonalizationFacet, RuntimeBuyerPhoto>>;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * Whether buyers may change `layer` (the plugin's `enabled`, which reads the seller's props)
 * and the options it reports. A failing hook is reported by the caller's error.
 */
export function runtimeBuyerOptions(
  kind: RuntimeLayerKind,
  layer: ArtworkRuntimePluginLayer,
): { enabled: boolean; options: RuntimeBuyerOption[]; error?: string } {
  const hooks = kind.personalization;
  if (!hooks || hooks.active?.(layer) === false) return { enabled: false, options: [] };
  try {
    const options = hooks.options(layer).map((option) => ({
      facet: option.facet,
      type: option.type,
      label: TYPE_LABELS[option.type] ?? option.type,
      previewable: PREVIEWABLE.has(option.type),
    }));
    return { enabled: hooks.enabled(layer), options };
  } catch (error) {
    return { enabled: false, options: [], error: messageOf(error) };
  }
}

/**
 * `layer` with the buyer's values applied, by facet: typed texts (blank ones keep the
 * seller's value) and photos (as the storefront passes an upload: `src` and its measured
 * size). The layer keeps its pinned version: buyers never upgrade a layer.
 */
export function applyRuntimeBuyerValues(
  kind: RuntimeLayerKind,
  layer: ArtworkRuntimePluginLayer,
  { texts = {}, images = {} }: RuntimeBuyerValues,
): { ok: true; layer: ArtworkRuntimePluginLayer } | { ok: false; error: string } {
  const values: PersonalizationValues = {};
  for (const [facet, text] of Object.entries(texts)) {
    if (text?.trim()) values[facet as PersonalizationFacet] = { text: text.trim() };
  }
  for (const [facet, photo] of Object.entries(images)) {
    if (!photo) continue;
    values[facet as PersonalizationFacet] = {
      src: photo.src,
      source: { isVector: false, size: { width: photo.width, height: photo.height } },
    };
  }
  if (Object.keys(values).length === 0 || !kind.personalization) return { ok: true, layer };
  try {
    return {
      ok: true,
      layer: kind.personalization.apply(layer, values) as ArtworkRuntimePluginLayer,
    };
  } catch (error) {
    return { ok: false, error: messageOf(error) };
  }
}
