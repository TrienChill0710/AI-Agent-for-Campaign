import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { computeShadowFramePadding } from '@makeit-pod/core/artwork/engines/text/shadowGeometry';
import {
  TEXT_FRAME_PADDING_BOTTOM,
  TEXT_FRAME_PADDING_LEFT,
  TEXT_FRAME_PADDING_RIGHT,
  TEXT_FRAME_PADDING_TOP,
} from '@makeit-pod/core/artwork/layers/text/textFrame';
import { useArtworkTextFrameGeometry } from '@/hooks/artwork/editor/warpText/useArtworkTextFrameGeometry';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultCircleWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/circle/circleDefaults';
import { createDefaultWaveWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/wavePresets';
import { createDefaultWrapWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapPresets';
import { defaultDistortPoints } from '@makeit-pod/core/artwork/layers/text/warp/engine/distort/distortEnvelope';
import type { ArtworkTextWarp } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';

function makeLayer(overrides: Partial<ArtworkTextLayer> = {}): ArtworkTextLayer {
  const base = createDefaultArtworkTextLayer({ x: 100, y: 200, zCoordinate: 1 });
  return { ...base, ...overrides };
}

function geometry(
  layer: ArtworkTextLayer,
  opts: Partial<Parameters<typeof useArtworkTextFrameGeometry>[0]> = {},
) {
  const { result } = renderHook(() =>
    useArtworkTextFrameGeometry({
      layer,
      isEditing: false,
      distortEditSize: null,
      measuredSize: { width: 80, height: 20 },
      warpBounds: { x: 0, y: 0 },
      ...opts,
    }),
  );
  return result.current;
}

const distortWarp: ArtworkTextWarp = { type: 'distort', payload: defaultDistortPoints(360, 30) };
const waveWarp: ArtworkTextWarp = { type: 'wave', payload: createDefaultWaveWarpPayload() };
const wrapWarp: ArtworkTextWarp = { type: 'wrap', payload: createDefaultWrapWarpPayload() };

function shadowFramePadding(layer: ArtworkTextLayer): number {
  const { shadow, font } = layer;
  return computeShadowFramePadding({
    style: shadow.style,
    color: shadow.color,
    offset: shadow.offset,
    angle: shadow.angle,
    blur: shadow.blur,
    outlineWidth: shadow.outlineWidth,
    fontSize: font.size,
    colorMode: shadow.colorMode,
    gradientStart: shadow.gradient.start.color,
    gradientEnd: shadow.gradient.end.color,
  });
}

describe('useArtworkTextFrameGeometry', () => {
  it('flags a plain layer as box-chrome, non-warp', () => {
    const g = geometry(makeLayer());
    expect(g.isMeshWarp).toBe(false);
    expect(g.isCircleWarp).toBe(false);
    expect(g.supportsBoxChrome).toBe(true);
    expect(g.padLeft).toBe(TEXT_FRAME_PADDING_LEFT);
  });

  it('builds a fit-width box frame from layer.width + the measured height', () => {
    const g = geometry(
      makeLayer({ width: 80, layout: { ...makeLayer().layout, mode: 'fit-width-box' } }),
    );
    // width = layer 80 + padL 8 + padR 10; height = measured 20 + padT 8 + padB 5
    expect(g.frameWidth).toBe(80 + TEXT_FRAME_PADDING_LEFT + TEXT_FRAME_PADDING_RIGHT);
    expect(g.frameHeight).toBe(20 + TEXT_FRAME_PADDING_TOP + TEXT_FRAME_PADDING_BOTTOM);
    // No mesh → no frame shift, frame anchored at layer coords minus padding.
    expect(g.frameShiftX).toBe(0);
    expect(g.frameShiftY).toBe(0);
    expect(g.frameX).toBe(100 - TEXT_FRAME_PADDING_LEFT);
    expect(g.frameY).toBe(200 - TEXT_FRAME_PADDING_TOP);
  });

  it('uses layer.width for scale-text width (not the measured width)', () => {
    const layer = makeLayer({ width: 250, layout: { ...makeLayer().layout, mode: 'scale-text' } });
    const g = geometry(layer);
    expect(g.frameWidth).toBe(250 + TEXT_FRAME_PADDING_LEFT + TEXT_FRAME_PADDING_RIGHT);
  });

  it('uses layer.width and layer.height for scale-text (not the measured size)', () => {
    const layer = makeLayer({
      width: 250,
      height: 60,
      layout: { ...makeLayer().layout, mode: 'scale-text' },
    });
    const g = geometry(layer);
    expect(g.frameWidth).toBe(250 + TEXT_FRAME_PADDING_LEFT + TEXT_FRAME_PADDING_RIGHT);
    expect(g.frameHeight).toBe(60 + TEXT_FRAME_PADDING_TOP + TEXT_FRAME_PADDING_BOTTOM);
  });

  it('falls back to layer.height for fit-width while the measure is stale', () => {
    const layer = makeLayer({
      width: 80,
      height: 300,
      layout: { ...makeLayer().layout, mode: 'fit-width-box' },
    });
    const g = geometry(layer, { isMeasureStale: true });
    expect(g.frameHeight).toBe(300 + TEXT_FRAME_PADDING_TOP + TEXT_FRAME_PADDING_BOTTOM);
  });

  it('returns to the measured height for fit-width once the measure is fresh', () => {
    const layer = makeLayer({
      width: 80,
      height: 300,
      layout: { ...makeLayer().layout, mode: 'fit-width-box' },
    });
    const g = geometry(layer, { isMeasureStale: false });
    expect(g.frameHeight).toBe(20 + TEXT_FRAME_PADDING_TOP + TEXT_FRAME_PADDING_BOTTOM);
  });

  it('leaves the fit-width width untouched by the stale flag', () => {
    const layer = makeLayer({
      width: 80,
      height: 300,
      layout: { ...makeLayer().layout, mode: 'fit-width-box' },
    });
    const stale = geometry(layer, { isMeasureStale: true });
    const fresh = geometry(layer, { isMeasureStale: false });
    expect(stale.frameWidth).toBe(80 + TEXT_FRAME_PADDING_LEFT + TEXT_FRAME_PADDING_RIGHT);
    expect(stale.frameWidth).toBe(fresh.frameWidth);
  });

  it('ignores the stale flag for scale-text, which never follows the measure', () => {
    const layer = makeLayer({
      width: 250,
      height: 60,
      layout: { ...makeLayer().layout, mode: 'scale-text' },
    });
    const stale = geometry(layer, { isMeasureStale: true });
    const fresh = geometry(layer, { isMeasureStale: false });
    expect(stale.frameHeight).toBe(60 + TEXT_FRAME_PADDING_TOP + TEXT_FRAME_PADDING_BOTTOM);
    expect(stale.frameHeight).toBe(fresh.frameHeight);
  });

  it('ignores the stale flag for mesh warps, which size from the measure', () => {
    for (const warp of [distortWarp, waveWarp, wrapWarp]) {
      const layer = makeLayer({ warp, height: 300 });
      const stale = geometry(layer, { isMeasureStale: true });
      const fresh = geometry(layer, { isMeasureStale: false });
      expect(stale.frameHeight).toBe(20 + stale.padTop + stale.padBottom);
      expect(stale.frameHeight).toBe(fresh.frameHeight);
    }
  });

  it('ignores the stale flag for circle warp, which sizes from its payload', () => {
    const payload = createDefaultCircleWarpPayload(99);
    const layer = makeLayer({ warp: { type: 'circle', payload }, height: 300 });
    const stale = geometry(layer, { isMeasureStale: true });
    const fresh = geometry(layer, { isMeasureStale: false });
    expect(stale.frameHeight).toBe(fresh.frameHeight);
  });

  it('defaults to a fresh measure when the flag is omitted', () => {
    const layer = makeLayer({
      width: 80,
      height: 300,
      layout: { ...makeLayer().layout, mode: 'fit-width-box' },
    });
    expect(geometry(layer).frameHeight).toBe(
      20 + TEXT_FRAME_PADDING_TOP + TEXT_FRAME_PADDING_BOTTOM,
    );
  });

  it('treats distort + wave + wrap as mesh warps and shifts the frame by warpBounds', () => {
    for (const warp of [distortWarp, waveWarp, wrapWarp]) {
      const layer = makeLayer({ warp, font: { ...makeLayer().font, size: 30 } });
      const g = geometry(layer, { warpBounds: { x: 5, y: 5 } });
      expect(g.isMeshWarp).toBe(true);
      expect(g.supportsBoxChrome).toBe(true); // default payload mode is 'normal'
      // frameShiftX = boundsX - 0; frameShiftY = boundsY - (-fontSize/2) = 5 + 15
      expect(g.frameShiftX).toBe(5);
      expect(g.frameShiftY).toBe(5 + 30 / 2);
      // Mesh size comes from measuredSize regardless of layout mode.
      expect(g.frameWidth).toBe(80 + TEXT_FRAME_PADDING_LEFT + TEXT_FRAME_PADDING_RIGHT);
    }
  });

  it('flags isWrapWarp true for a wrap layer and false otherwise', () => {
    expect(geometry(makeLayer({ warp: wrapWarp })).isWrapWarp).toBe(true);
    expect(geometry(makeLayer({ warp: waveWarp })).isWrapWarp).toBe(false);
    expect(geometry(makeLayer()).isWrapWarp).toBe(false);
  });

  it('prefers distortEditSize over measuredSize while editing a mesh layer', () => {
    const layer = makeLayer({ warp: distortWarp });
    const g = geometry(layer, { isEditing: true, distortEditSize: { width: 300, height: 40 } });
    expect(g.frameWidth).toBe(300 + g.padLeft + g.padRight);
    expect(g.frameHeight).toBe(40 + g.padTop + g.padBottom);
  });

  it('grows the frame to contain an enabled shadow with outline width', () => {
    const layer = makeLayer({
      width: 80,
      layout: { ...makeLayer().layout, mode: 'fit-width-box' },
      font: { ...makeLayer().font, size: 40 },
      shadow: {
        ...makeLayer().shadow,
        enabled: true,
        style: 'outline',
        offset: 0,
        angle: 0,
        blur: 0,
        outlineWidth: 100,
      },
    });
    const g = geometry(layer);
    const extra = shadowFramePadding(layer);
    expect(extra).toBe(Math.ceil((40 * 100) / 160));
    expect(g.padLeft).toBe(TEXT_FRAME_PADDING_LEFT + extra);
    expect(g.padRight).toBe(TEXT_FRAME_PADDING_RIGHT + extra);
    expect(g.padTop).toBe(TEXT_FRAME_PADDING_TOP + extra);
    expect(g.padBottom).toBe(TEXT_FRAME_PADDING_BOTTOM + extra);
    expect(g.frameWidth).toBe(80 + g.padLeft + g.padRight);
    expect(g.frameHeight).toBe(20 + g.padTop + g.padBottom);
  });

  it('grows the frame when offset increases for drop shadow', () => {
    const smallOffset = makeLayer({
      font: { ...makeLayer().font, size: 40 },
      shadow: {
        ...makeLayer().shadow,
        enabled: true,
        style: 'drop',
        offset: 10,
        angle: 45,
        blur: 0,
      },
    });
    const largeOffset = makeLayer({
      font: { ...makeLayer().font, size: 40 },
      shadow: {
        ...makeLayer().shadow,
        enabled: true,
        style: 'drop',
        offset: 80,
        angle: 45,
        blur: 0,
      },
    });
    const gSmall = geometry(smallOffset);
    const gLarge = geometry(largeOffset);
    expect(gLarge.frameWidth).toBeGreaterThan(gSmall.frameWidth);
    expect(gLarge.frameHeight).toBeGreaterThan(gSmall.frameHeight);
  });

  it('keeps the text anchored when growing the frame for shadow padding', () => {
    const base = makeLayer();
    const shadowLayer = makeLayer({
      font: { ...base.font, size: 40 },
      shadow: {
        ...base.shadow,
        enabled: true,
        style: 'block',
        offset: 30,
        outlineWidth: 60,
      },
    });
    const gPlain = geometry(base);
    const gShadow = geometry(shadowLayer);
    // The text origin (frameX + padLeft) stays constant; only the frame grows outward.
    expect(gShadow.frameX + gShadow.padLeft).toBe(gPlain.frameX + gPlain.padLeft);
    expect(gShadow.frameY + gShadow.padTop).toBe(gPlain.frameY + gPlain.padTop);
    expect(gShadow.frameWidth).toBeGreaterThan(gPlain.frameWidth);
    expect(gShadow.frameHeight).toBeGreaterThan(gPlain.frameHeight);
  });

  it('keeps circle padding symmetric when shadow is enabled', () => {
    const layer = makeLayer({
      warp: { type: 'circle', payload: createDefaultCircleWarpPayload(99) },
      shadow: {
        ...makeLayer().shadow,
        enabled: true,
        style: 'drop',
        offset: 20,
        blur: 15,
      },
    });
    const g = geometry(layer);
    expect(g.padLeft).toBe(g.padRight);
    expect(g.padTop).toBe(g.padBottom);
  });

  it('grows circle padding symmetrically and more when aligning text outside the arc', () => {
    const centerCircle: ArtworkTextWarp = {
      type: 'circle',
      payload: { ...createDefaultCircleWarpPayload(99), verticalAlign: 'center' },
    };
    const gCenter = geometry(makeLayer({ warp: centerCircle }));
    expect(gCenter.isCircleWarp).toBe(true);
    expect(gCenter.supportsBoxChrome).toBe(false);
    // Symmetric padding on all sides.
    expect(gCenter.padLeft).toBe(gCenter.padRight);
    expect(gCenter.padTop).toBe(gCenter.padBottom);

    const topCircle: ArtworkTextWarp = {
      type: 'circle',
      payload: { ...createDefaultCircleWarpPayload(99), verticalAlign: 'top' },
    };
    const gTop = geometry(makeLayer({ warp: topCircle, font: { ...makeLayer().font, size: 40 } }));
    // 'top' spills glyphs outside the arc → larger pad than the centered case.
    expect(gTop.padLeft).toBeGreaterThan(gCenter.padLeft);
  });

  // ── Flip/rotate stability ──
  // The frame center is the rotate/flip pivot (text stays inside the frame).
  // Two fixes keep the ink centered in the frame so flip/rotate doesn't shift:
  //  (1) symmetric box padding (padLeft == padRight, padTop == padBottom)
  //  (2) frameShift no longer flips to `2*padLeft - raw` (that compensation
  //      made the frame JUMP by ~2*padLeft on flip when bounds ≈ 0, the heavy
  //      jump reported on distort/wave/wrap). frameShift now equals the raw
  //      warpBounds offset regardless of flip.
  describe('flip/rotate stability', () => {
    it('uses symmetric box padding so the ink center sits on the frame center', () => {
      expect(TEXT_FRAME_PADDING_LEFT).toBe(TEXT_FRAME_PADDING_RIGHT);
      expect(TEXT_FRAME_PADDING_TOP).toBe(TEXT_FRAME_PADDING_BOTTOM);
    });

    it('frameShift is independent of flipX/flipY (no 2*padLeft - raw compensation)', () => {
      const base = makeLayer({ warp: distortWarp, font: { ...makeLayer().font, size: 30 } });
      const unflipped = geometry(base, { warpBounds: { x: 5, y: 5 } });
      const flippedX = geometry(
        { ...base, transform: { flipX: true, flipY: false } },
        { warpBounds: { x: 5, y: 5 } },
      );
      const flippedY = geometry(
        { ...base, transform: { flipX: false, flipY: true } },
        { warpBounds: { x: 5, y: 5 } },
      );
      // Same frameShift regardless of flip → the frame (and the render-node
      // flip about the frame center) is stable. The previous flip-bù made
      // frameShift jump to 2*padLeft - raw on flipX, shifting the text.
      expect(flippedX.frameShiftX).toBe(unflipped.frameShiftX);
      expect(flippedX.frameShiftY).toBe(unflipped.frameShiftY);
      expect(flippedY.frameShiftX).toBe(unflipped.frameShiftX);
      expect(flippedY.frameShiftY).toBe(unflipped.frameShiftY);
      expect(flippedX.frameX).toBe(unflipped.frameX);
      expect(flippedX.frameY).toBe(unflipped.frameY);
    });

    it('a plain layer has zero frameShift (ink at layer.xCoordinate, centered in frame)', () => {
      const g = geometry(makeLayer({ xCoordinate: 100, yCoordinate: 200, width: 80 }));
      expect(g.frameShiftX).toBe(0);
      expect(g.frameShiftY).toBe(0);
      // With symmetric padding the frame center equals the ink center, so a
      // render-node flip about the frame center is a true reflection — no shift.
      expect(g.frameX + g.frameWidth / 2).toBe(100 + 80 / 2);
    });
  });
});
