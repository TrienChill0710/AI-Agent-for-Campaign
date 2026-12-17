import { readFileSync } from 'node:fs';
import { createBakeContext } from '@makeit-pod/core/artwork/bake/context';
import { join } from 'node:path';
import { renderHook } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import { createMemoryFontEngine } from '@makeit-pod/core/artwork/engines/font/memory';
import { createHarfBuzzShaper } from '@makeit-pod/core/artwork/engines/font/shaper';
import { buildTextGeometry } from '@makeit-pod/core/artwork/engines/text/toPath';
import type { ArtworkTextWarp } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { bakeTextLayer } from '@makeit-pod/core/artwork/layers/text/bake';
import {
  measuredContentHeight,
  measuredContentWidth,
} from '@makeit-pod/core/artwork/layers/text/contentBox';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultCircleWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/circle/circleDefaults';
import { createDefaultWaveWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/wavePresets';
import { createDefaultWrapWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapPresets';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import {
  applyTextWarp,
  warpLayoutBoxWidth,
} from '@makeit-pod/core/artwork/layers/text/warp/applyWarp';
import { defaultDistortPoints } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import { useArtworkTextFrameGeometry } from '@/hooks/artwork/editor/warpText/useArtworkTextFrameGeometry';
import { artworkTextWarps, artworkLayerSet } from '@/lib/artwork/layerSet';

/**
 * Baking places warped text where the editor does at rest: the frame from
 * `useArtworkTextFrameGeometry` (rotation and flip pivot at its centre) and the content
 * offset `ArtworkTextRenderNode` applies inside it (`padding − warped bounds`).
 */

const font = (file: string) => {
  const buffer = readFileSync(join(process.cwd(), 'src/fonts', file));
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.length) as ArrayBuffer;
};

let services: BakeServices;

beforeAll(async () => {
  const shaper = createHarfBuzzShaper(await import('harfbuzzjs'));
  services = {
    fontEngine: createMemoryFontEngine({
      shaper,
      fonts: [{ family: 'Inter', weight: 600, data: font('Inter_18pt-SemiBold.ttf') }],
    }),
    imageSize: () => null,
  };
});

function warpedLayer(warp: ArtworkTextWarp): ArtworkTextLayer {
  const base = createDefaultArtworkTextLayer({
    warps: artworkTextWarps,
    id: 'text-1',
    x: 100,
    y: 200,
    zCoordinate: 1,
    warp,
  });
  return {
    ...base,
    width: 320,
    height: 90,
    rotation: 30,
    transform: { flipX: true, flipY: false },
    content: { ...base.content, text: 'Warped text' },
    font: { ...base.font, family: 'Inter', weight: 600, size: 48 },
  };
}

type Matrix = readonly number[];
const apply = (m: Matrix, x: number, y: number) => ({
  x: m[0] * x + m[2] * y + m[4],
  y: m[1] * x + m[3] * y + m[5],
});

/** The editor's chain: frame position, rotation about the frame centre, flip about it, content offset. */
function editorPoint(
  frame: ReturnType<typeof useArtworkTextFrameGeometry>,
  layer: ArtworkTextLayer,
  content: { x: number; y: number },
  p: { x: number; y: number },
) {
  const cx = frame.frameWidth / 2;
  const cy = frame.frameHeight / 2;
  // Inside the render node group: flip about the frame centre.
  const local = { x: content.x + p.x, y: content.y + p.y };
  const flipped = {
    x: cx + (layer.transform.flipX ? -1 : 1) * (local.x - cx),
    y: cy + (layer.transform.flipY ? -1 : 1) * (local.y - cy),
  };
  // ArtworkLayerFrame: rotate about the frame centre, then place the frame.
  const rad = ((layer.rotation ?? 0) * Math.PI) / 180;
  const dx = flipped.x - cx;
  const dy = flipped.y - cy;
  return {
    x: frame.frameX + cx + dx * Math.cos(rad) - dy * Math.sin(rad),
    y: frame.frameY + cy + dx * Math.sin(rad) + dy * Math.cos(rad),
  };
}

describe('baked warped text placement', () => {
  const cases: Array<[string, ArtworkTextWarp]> = [
    ['circle', { type: 'circle', payload: createDefaultCircleWarpPayload(140) }],
    ['distort', { type: 'distort', payload: defaultDistortPoints(320, 48) } as ArtworkTextWarp],
    ['wave', { type: 'wave', payload: createDefaultWaveWarpPayload() }],
    ['wrap', { type: 'wrap', payload: createDefaultWrapWarpPayload() }],
  ];

  it.each(cases)('matches the editor for %s', async (_name, warp) => {
    const layer = warpedLayer(warp);
    const layout = await services.fontEngine.layoutText({
      font: { family: 'Inter', weight: 600 },
      fontSize: layer.font.size,
      text: layer.content.text,
      letterSpacing: layer.layout.letterSpacing,
      lineHeight: layer.layout.lineHeight,
      boxWidth: warpLayoutBoxWidth(artworkTextWarps, layer),
      mode: layer.layout.mode,
      align: layer.layout.align,
      minSize: layer.layout.minSize,
      maxSize: layer.layout.maxSize,
    });
    const geometry = applyTextWarp(artworkTextWarps, buildTextGeometry(layout), layer).geometry;
    const { result } = renderHook(() =>
      useArtworkTextFrameGeometry({
        layer,
        isEditing: false,
        measuredSize: {
          width: measuredContentWidth(geometry, false),
          height: measuredContentHeight(geometry, false),
        },
        warpBounds: { x: geometry.bounds.x, y: geometry.bounds.y },
      }),
    );
    const frame = result.current;
    const content = {
      x: frame.padLeft - geometry.bounds.x,
      y: frame.padTop - geometry.bounds.y,
    };

    const node = await bakeTextLayer(layer, createBakeContext(artworkLayerSet, services));
    if (!node) throw new Error('expected a node');
    for (const p of [
      { x: geometry.bounds.x, y: geometry.bounds.y },
      {
        x: geometry.bounds.x + geometry.bounds.width,
        y: geometry.bounds.y + geometry.bounds.height,
      },
    ]) {
      const baked = apply(node.transform, p.x, p.y);
      const expected = editorPoint(frame, layer, content, p);
      expect(baked.x).toBeCloseTo(expected.x, 6);
      expect(baked.y).toBeCloseTo(expected.y, 6);
    }
  });
});
