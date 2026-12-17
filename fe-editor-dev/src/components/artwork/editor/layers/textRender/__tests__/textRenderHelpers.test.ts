import { describe, expect, it } from 'vitest';

import { effectParamSigs } from '@/components/artwork/editor/layers/textRender/textRenderHelpers';
import { measuredContentHeight } from '@makeit-pod/core/artwork/layers/text/contentBox';
import type { TextGeometry, TextLineRange } from '@makeit-pod/core/artwork/engines/text/types';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';

function makeGeometry(args: {
  lineRanges: TextLineRange[];
  lineHeightPx: number;
  boundsHeight?: number;
}): TextGeometry {
  return {
    glyphs: [],
    paths: [],
    lineRanges: args.lineRanges,
    bounds: { x: 0, y: 0, width: 100, height: args.boundsHeight ?? 0 },
    metrics: { ascent: 0, descent: 0, lineHeightPx: args.lineHeightPx },
  };
}

function makeLines(count: number, fontScale?: number): TextLineRange[] {
  return Array.from({ length: count }, (_, index) => ({
    start: index,
    end: index + 1,
    width: 50,
    ...(fontScale === undefined ? {} : { fontScale }),
  }));
}

describe('measuredContentHeight', () => {
  it('sums the unscaled line height when fit-width lines carry no fontScale', () => {
    const geometry = makeGeometry({ lineRanges: makeLines(3), lineHeightPx: 12 });
    expect(measuredContentHeight(geometry, true)).toBe(36);
  });

  it('treats an explicit fontScale of 1 the same as no fontScale', () => {
    const geometry = makeGeometry({ lineRanges: makeLines(3, 1), lineHeightPx: 12 });
    expect(measuredContentHeight(geometry, true)).toBe(36);
  });

  it('scales the line height by fontScale for scale-text geometry', () => {
    const geometry = makeGeometry({ lineRanges: makeLines(1, 0.06), lineHeightPx: 200 });
    expect(measuredContentHeight(geometry, true)).toBe(12);
  });

  it('does not report the unscaled maxSize height for a downscaled scale-text layout', () => {
    const geometry = makeGeometry({ lineRanges: makeLines(2, 0.25), lineHeightPx: 200 });
    expect(measuredContentHeight(geometry, true)).toBe(100);
    expect(measuredContentHeight(geometry, true)).not.toBe(400);
  });

  it('sums per-line scales independently', () => {
    const geometry = makeGeometry({
      lineRanges: [
        { start: 0, end: 1, width: 50, fontScale: 0.5 },
        { start: 1, end: 2, width: 50, fontScale: 0.25 },
      ],
      lineHeightPx: 100,
    });
    expect(measuredContentHeight(geometry, true)).toBe(75);
  });

  it('rounds the summed height up', () => {
    const geometry = makeGeometry({ lineRanges: makeLines(1, 0.101), lineHeightPx: 100 });
    expect(measuredContentHeight(geometry, true)).toBe(11);
  });

  it('clamps to a minimum of 1', () => {
    const geometry = makeGeometry({ lineRanges: makeLines(1, 0), lineHeightPx: 200 });
    expect(measuredContentHeight(geometry, true)).toBe(1);
  });

  it('falls back to the ink bounds height for warped text', () => {
    const geometry = makeGeometry({
      lineRanges: makeLines(2, 0.5),
      lineHeightPx: 200,
      boundsHeight: 64.2,
    });
    expect(measuredContentHeight(geometry, false)).toBe(65);
  });

  it('falls back to the ink bounds height when there are no line ranges', () => {
    const geometry = makeGeometry({ lineRanges: [], lineHeightPx: 200, boundsHeight: 30 });
    expect(measuredContentHeight(geometry, true)).toBe(30);
  });
});

describe('effectParamSigs', () => {
  const base = createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 });
  const withFill = (layer: typeof base, color: string) => ({
    ...layer,
    fill: { ...layer.fill, color },
  });

  it('keys the Detailed 3D foreground on the text fill without touching the shadow sig', () => {
    const layer = {
      ...base,
      shadow: { ...base.shadow, enabled: true, style: 'outline' as const },
    };
    const before = effectParamSigs(withFill(layer, '#111111'), 1);
    const after = effectParamSigs(withFill(layer, '#222222'), 1);
    expect(after.shadow).toBe(before.shadow);
    expect(after.shadowForeground).not.toBe(before.shadowForeground);
    expect(after.all).not.toBe(before.all);
  });

  it('ignores the text fill for shadow styles that have no foreground canvas', () => {
    const layer = {
      ...base,
      shadow: { ...base.shadow, enabled: true, style: 'drop' as const },
    };
    const before = effectParamSigs(withFill(layer, '#111111'), 1);
    const after = effectParamSigs(withFill(layer, '#222222'), 1);
    expect(after.shadowForeground).toBe(before.shadowForeground);
    expect(after.all).toBe(before.all);
  });
});
