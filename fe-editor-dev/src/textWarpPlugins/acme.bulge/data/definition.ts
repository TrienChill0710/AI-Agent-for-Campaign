import {
  type EnvelopeCurves,
  makeBezierFn,
  PLUGIN_API_VERSION,
  type TextLayerWithWarp,
  type TextWarpPluginDefinition,
  warpGeometryThroughEnvelope,
} from '@makeit-pod/core/artwork/plugin/api';
import type { AcmeBulgePayload } from './schema';

export const DEFAULT_ACME_BULGE_AMOUNT = 0.6;

// 360 px box → 60 px font: a bold headline look.
const FONT_RATIO = 60 / 360;

const clampAmount = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : DEFAULT_ACME_BULGE_AMOUNT;

/**
 * Top and bottom edges of the layer box, pinched towards the middle at both ends by
 * `amount` / 4 of the height each, so the text is full height only at its centre.
 */
function bulgeCurves(layer: TextLayerWithWarp<'acme.bulge'>): EnvelopeCurves {
  const width = Math.max(1, layer.width);
  const height = Math.max(1, layer.height);
  const pinch = (layer.warp.payload.amount * height) / 4;
  // A quadratic through the end points and (width / 2, peak): control = 2·peak − mean(ends).
  const edge = (end: number, peak: number) =>
    makeBezierFn([
      { x: 0, y: end },
      { x: width / 2, y: 2 * peak - end },
      { x: width, y: end },
    ]);
  return { top: edge(pinch, 0), bottom: edge(height - pinch, height), width };
}

/** Text swollen at its centre and pinched at both ends (a fake Special Text). */
export const acmeBulgeWarpDefinition: TextWarpPluginDefinition<'acme.bulge'> = {
  type: 'acme.bulge',
  apiVersion: PLUGIN_API_VERSION,
  insertion: {
    aspect: 360 / 140,
    clampToBoard: false,
    buildWarp: () => ({ type: 'acme.bulge', payload: { amount: DEFAULT_ACME_BULGE_AMOUNT } }),
    fit: { fontRatio: FONT_RATIO, mode: 'fit-width-box' },
  },

  normalize: (raw): AcmeBulgePayload => ({ amount: clampAmount(raw?.amount) }),

  apply: (base, layer) => ({
    geometry: warpGeometryThroughEnvelope(
      base,
      bulgeCurves(layer),
      Math.max(1, layer.width),
      layer.font.size,
      layer.layout.align,
    ).geometry,
  }),

  // The envelope is the layer box, so a resize is the box itself, font scaled with its width.
  planResize: (layer, box) => ({
    bounds: {
      width: Math.max(1, Math.round(box.width)),
      height: Math.max(1, Math.round(box.height)),
      rotation: box.rotation,
    },
    font: { size: Math.max(1, layer.font.size * (box.width / Math.max(1, layer.width))) },
    warp: layer.warp,
  }),

  envelopeBounds: (layer) => ({
    minX: 0,
    minY: 0,
    maxX: Math.max(1, layer.width),
    maxY: Math.max(1, layer.height),
  }),

  // `amount` is relative to the box, so scaling the box is enough.
  scalePayload: (payload) => payload,
};
