import {
  normaliseSvg,
  type SvgNodeLike,
  type SvgNormalisation,
} from '@makeit-pod/core/artwork/layers/vector/normaliseSvg';
import { getSvgText } from '@/lib/artwork/vectorRasterize';

/** A vector's normalised SVG and what `normaliseSvg` found in it. */
export interface NormalisedVector extends SvgNormalisation {
  markup: string;
}

/** The SVG `markup` normalised (`normaliseSvg`); null when it is not a drawable, sized SVG. */
export function normaliseVectorMarkup(markup: string): NormalisedVector | null {
  const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
  if (doc.querySelector('parsererror')) return null;
  const result = normaliseSvg(doc.documentElement as unknown as SvgNodeLike);
  if ('error' in result) return null;
  return { ...result, markup: new XMLSerializer().serializeToString(doc.documentElement) };
}

/** A stored vector source as its file describes it. */
export interface VectorSourceInfo {
  /** Natural size; null when the SVG gives none (callers keep the layer box, as before). */
  size: { width: number; height: number } | null;
}

/**
 * A vector source's natural size, read from its file by `normaliseSvg` rather than from a
 * browser `<img>`. Null when it cannot be fetched or is not an SVG.
 */
export async function inspectVectorSource(src: string): Promise<VectorSourceInfo | null> {
  let markup: string;
  try {
    markup = await getSvgText(src);
  } catch {
    return null;
  }
  const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
  if (doc.querySelector('parsererror')) return null;
  const result = normaliseSvg(doc.documentElement as unknown as SvgNodeLike);
  if ('error' in result) return result.error === 'svg has no size' ? { size: null } : null;
  return { size: { width: result.width, height: result.height } };
}

/** The file to store in place of `file`: its normalised SVG, with what was found in it. */
export async function normaliseVectorFile(
  file: File,
): Promise<{ file: File; vector: NormalisedVector } | null> {
  const vector = normaliseVectorMarkup(await file.text());
  if (!vector) return null;
  return { file: new File([vector.markup], file.name, { type: 'image/svg+xml' }), vector };
}
