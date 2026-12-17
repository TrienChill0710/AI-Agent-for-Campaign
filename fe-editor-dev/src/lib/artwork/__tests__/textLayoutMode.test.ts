import { describe, expect, it } from 'vitest';

import {
  isAutoHeightText,
  plainTextLayoutSignature,
  scaleTextModeBounds,
  textLayerMinFontSize,
  withScaleTextMaxSize,
  withScaleTextMinSize,
} from '@makeit-pod/core/artwork/layers/text/textLayoutMode';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultCircleWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/circle/circleDefaults';

function makeLayer(overrides: Partial<ArtworkTextLayer> = {}): ArtworkTextLayer {
  const base = createDefaultArtworkTextLayer({ x: 10, y: 20, zCoordinate: 1 });
  return { ...base, ...overrides };
}

function withLayout(layer: ArtworkTextLayer, layout: Partial<ArtworkTextLayer['layout']>) {
  return makeLayer({ ...layer, layout: { ...layer.layout, ...layout } });
}

function withFont(layer: ArtworkTextLayer, font: Partial<ArtworkTextLayer['font']>) {
  return makeLayer({ ...layer, font: { ...layer.font, ...font } });
}

describe('isAutoHeightText', () => {
  it('is true only for unwarped fit-width text', () => {
    const layer = withLayout(makeLayer(), { mode: 'fit-width-box' });
    expect(isAutoHeightText(layer)).toBe(true);
  });

  it('is false in scale-text', () => {
    expect(isAutoHeightText(withLayout(makeLayer(), { mode: 'scale-text' }))).toBe(false);
  });

  it('is false for warped text even in fit-width', () => {
    const layer = withLayout(makeLayer(), { mode: 'fit-width-box' });
    const circle = makeLayer({
      ...layer,
      warp: { type: 'circle', payload: createDefaultCircleWarpPayload(99) },
    });
    expect(isAutoHeightText(circle)).toBe(false);
  });
});

describe('textLayerMinFontSize', () => {
  it('lets plain text go below 8px but keeps the floor for special text', () => {
    expect(textLayerMinFontSize(makeLayer())).toBe(1);
    const circle = makeLayer({
      warp: { type: 'circle', payload: createDefaultCircleWarpPayload(99) },
    });
    expect(textLayerMinFontSize(circle)).toBe(8);
  });
});

describe('scaleTextModeBounds', () => {
  it('keeps a max size the user configured above the current font size', () => {
    const layer = withFont(withLayout(makeLayer(), { minSize: 8, maxSize: 200 }), { size: 12 });
    expect(scaleTextModeBounds(layer)).toEqual({ minSize: 8, maxSize: 200 });
  });

  it('raises the max size to the font size when the font outgrew it', () => {
    const layer = withFont(withLayout(makeLayer(), { minSize: 8, maxSize: 12 }), { size: 96 });
    expect(scaleTextModeBounds(layer)).toEqual({ minSize: 8, maxSize: 96 });
  });

  it('leaves a fresh layer without bounds instead of writing the font size into max', () => {
    const layer = withFont(makeLayer(), { size: 40 });
    expect(layer.layout.minSize).toBeUndefined();
    expect(layer.layout.maxSize).toBeUndefined();
    expect(scaleTextModeBounds(layer)).toEqual({ minSize: undefined, maxSize: undefined });
  });

  it('keeps a min size the user configured when max is empty', () => {
    const layer = withFont(withLayout(makeLayer(), { minSize: 20 }), { size: 12 });
    expect(scaleTextModeBounds(layer)).toEqual({ minSize: 20, maxSize: undefined });
  });

  it('clamps the min size so it never exceeds the max size', () => {
    const layer = withFont(withLayout(makeLayer(), { minSize: 60, maxSize: 20 }), { size: 30 });
    expect(scaleTextModeBounds(layer)).toEqual({ minSize: 30, maxSize: 30 });
  });

  it('leaves an already valid min size alone', () => {
    const layer = withFont(withLayout(makeLayer(), { minSize: 10, maxSize: 200 }), { size: 12 });
    expect(scaleTextModeBounds(layer).minSize).toBe(10);
  });

  it('is idempotent across repeated mode toggles', () => {
    const layer = withFont(withLayout(makeLayer(), { minSize: 8, maxSize: 200 }), { size: 12 });
    const first = scaleTextModeBounds(layer);
    const second = scaleTextModeBounds(withLayout(layer, first));
    expect(second).toEqual(first);
  });

  it('does not shrink the max size when the font size is smaller', () => {
    const layer = withFont(withLayout(makeLayer(), { minSize: 8, maxSize: 200 }), { size: 12 });
    expect(scaleTextModeBounds(layer).maxSize).not.toBe(12);
  });
});

describe('withScaleTextMinSize / withScaleTextMaxSize', () => {
  it('raises an explicit max when the new min exceeds it', () => {
    expect(withScaleTextMinSize({ minSize: 8, maxSize: 12 }, 20)).toEqual({
      minSize: 20,
      maxSize: 20,
    });
  });

  it('does not fill an empty max when setting min', () => {
    expect(withScaleTextMinSize({ minSize: undefined, maxSize: undefined }, 20)).toEqual({
      minSize: 20,
      maxSize: undefined,
    });
  });

  it('clears min and leaves max untouched', () => {
    expect(withScaleTextMinSize({ minSize: 8, maxSize: 12 }, undefined)).toEqual({
      minSize: undefined,
      maxSize: 12,
    });
  });

  it('lowers an explicit min when the new max falls below it', () => {
    expect(withScaleTextMaxSize({ minSize: 20, maxSize: 40 }, 10)).toEqual({
      minSize: 10,
      maxSize: 10,
    });
  });

  it('clears max and leaves min untouched', () => {
    expect(withScaleTextMaxSize({ minSize: 8, maxSize: 12 }, undefined)).toEqual({
      minSize: 8,
      maxSize: undefined,
    });
  });
});

describe('plainTextLayoutSignature', () => {
  it('is stable for an unchanged layer', () => {
    const layer = makeLayer();
    expect(plainTextLayoutSignature(layer)).toBe(plainTextLayoutSignature(makeLayer()));
  });

  it('changes when the text content changes', () => {
    const layer = makeLayer();
    const next = makeLayer({ content: { text: `${layer.content.text}!` } });
    expect(plainTextLayoutSignature(next)).not.toBe(plainTextLayoutSignature(layer));
  });

  it.each([
    ['family', { family: 'Some Other Font' }],
    ['weight', { weight: 700 }],
    ['size', { size: 48 }],
  ] as const)('changes when font.%s changes', (_label, font) => {
    const layer = makeLayer();
    expect(plainTextLayoutSignature(withFont(layer, font))).not.toBe(
      plainTextLayoutSignature(layer),
    );
  });

  it.each([
    ['mode', { mode: 'scale-text' as const }],
    ['lineHeight', { lineHeight: 24 }],
    ['letterSpacing', { letterSpacing: 3 }],
    ['minSize', { minSize: 10 }],
    ['maxSize', { maxSize: 200 }],
  ])('changes when layout.%s changes', (_label, layout) => {
    const layer = withLayout(makeLayer(), { mode: 'fit-width-box' });
    expect(plainTextLayoutSignature(withLayout(layer, layout))).not.toBe(
      plainTextLayoutSignature(layer),
    );
  });

  it('separates the fit-width and scale-text layouts of the same layer', () => {
    const layer = makeLayer();
    const fitWidth = withLayout(layer, { mode: 'fit-width-box' });
    const scaleText = withLayout(layer, { mode: 'scale-text' });
    expect(plainTextLayoutSignature(fitWidth)).not.toBe(plainTextLayoutSignature(scaleText));
  });

  it('ignores width and height so a resize drag does not invalidate the measure', () => {
    const layer = makeLayer({ width: 100, height: 40 });
    const resized = makeLayer({ ...layer, width: 340, height: 260 });
    expect(plainTextLayoutSignature(resized)).toBe(plainTextLayoutSignature(layer));
  });

  it('ignores position, rotation and opacity', () => {
    const layer = makeLayer();
    const moved = makeLayer({
      ...layer,
      xCoordinate: 999,
      yCoordinate: 888,
      rotation: 45,
      opacity: 30,
    });
    expect(plainTextLayoutSignature(moved)).toBe(plainTextLayoutSignature(layer));
  });

  it('ignores paint-only properties that cannot change the wrap', () => {
    const layer = makeLayer();
    const restyled = makeLayer({
      ...layer,
      fill: { ...layer.fill, color: '#ff0000' },
      stroke: { ...layer.stroke, enabled: true, weight: 4 },
      shadow: { ...layer.shadow, enabled: true },
    });
    expect(plainTextLayoutSignature(restyled)).toBe(plainTextLayoutSignature(layer));
  });

  it('ignores alignment, which shifts glyphs without changing the line count', () => {
    const layer = withLayout(makeLayer(), { align: 'start', verticalAlign: 'top' });
    const aligned = withLayout(layer, { align: 'center', verticalAlign: 'bottom' });
    expect(plainTextLayoutSignature(aligned)).toBe(plainTextLayoutSignature(layer));
  });
});
