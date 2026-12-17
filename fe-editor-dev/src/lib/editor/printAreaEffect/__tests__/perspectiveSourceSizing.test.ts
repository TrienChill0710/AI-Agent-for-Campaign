import { describe, expect, it } from 'vitest';
import {
  buildPerspectiveSourceKey,
  computePerspectiveRenderPixelRatio,
  computePerspectiveSourceSize,
  MAX_LIVE_PERSPECTIVE_PIXEL_RATIO_MULTIPLIER,
  MAX_PERSPECTIVE_SOURCE_EDGE,
  PERSPECTIVE_SOURCE_BUCKET,
} from '../perspectiveSourceSizing';

function legacySourceSize(
  renderW: number,
  renderH: number,
  dpr: number,
  floor?: { width: number; height: number } | null,
) {
  const outputW = Math.max(1, renderW);
  const outputH = Math.max(1, renderH);
  const safeDpr = Math.max(1, dpr || 1);
  const minEdge = Math.max(1e-6, Math.min(outputW, outputH));
  const maxEdge = Math.max(outputW, outputH);
  const rawScale = Math.max(safeDpr, 24 / minEdge);
  const cappedScale = Math.min(rawScale, MAX_PERSPECTIVE_SOURCE_EDGE / maxEdge);
  let sourceW = Math.max(
    PERSPECTIVE_SOURCE_BUCKET,
    Math.ceil((outputW * cappedScale) / PERSPECTIVE_SOURCE_BUCKET) * PERSPECTIVE_SOURCE_BUCKET,
  );
  let sourceH = Math.max(
    PERSPECTIVE_SOURCE_BUCKET,
    Math.ceil((outputH * cappedScale) / PERSPECTIVE_SOURCE_BUCKET) * PERSPECTIVE_SOURCE_BUCKET,
  );
  if (floor) {
    sourceW = Math.max(sourceW, floor.width);
    sourceH = Math.max(sourceH, floor.height);
  }
  return { sourceWidth: sourceW, sourceHeight: sourceH };
}

describe('computePerspectiveSourceSize', () => {
  const cases: Array<[number, number, number]> = [
    [200, 200, 1],
    [200, 200, 2],
    [150, 400, 2],
    [1, 1, 1],
    [12, 3000, 3],
    [5000, 5000, 2],
    [37, 91, 1.5],
  ];

  it.each(cases)('khớp công thức gốc với %ix%i @dpr%s', (width, height, dpr) => {
    const next = computePerspectiveSourceSize({
      renderWidth: width,
      renderHeight: height,
      devicePixelRatio: dpr,
    });
    const legacy = legacySourceSize(width, height, dpr);

    expect(next.sourceWidth).toBe(legacy.sourceWidth);
    expect(next.sourceHeight).toBe(legacy.sourceHeight);
  });

  it('luôn bội số của bucket và không nhỏ hơn 1 bucket', () => {
    const { sourceWidth, sourceHeight } = computePerspectiveSourceSize({
      renderWidth: 3,
      renderHeight: 7,
      devicePixelRatio: 1,
    });

    expect(sourceWidth % PERSPECTIVE_SOURCE_BUCKET).toBe(0);
    expect(sourceHeight % PERSPECTIVE_SOURCE_BUCKET).toBe(0);
    expect(sourceWidth).toBeGreaterThanOrEqual(PERSPECTIVE_SOURCE_BUCKET);
  });

  it('không thu nhỏ source xuống dưới floor khi đang transform', () => {
    const floor = { width: 1024, height: 1024 };
    const { sourceWidth, sourceHeight } = computePerspectiveSourceSize({
      renderWidth: 100,
      renderHeight: 100,
      devicePixelRatio: 1,
      floor,
    });

    expect(sourceWidth).toBe(floor.width);
    expect(sourceHeight).toBe(floor.height);
  });

  it('cap cạnh lớn nhất để không cấp phát canvas khổng lồ', () => {
    const { sourceWidth } = computePerspectiveSourceSize({
      renderWidth: 8000,
      renderHeight: 100,
      devicePixelRatio: 4,
    });

    expect(sourceWidth).toBeLessThanOrEqual(
      MAX_PERSPECTIVE_SOURCE_EDGE + PERSPECTIVE_SOURCE_BUCKET,
    );
  });
});

describe('computePerspectiveRenderPixelRatio', () => {
  it('bằng dpr khi source và quad cùng kích thước', () => {
    expect(
      computePerspectiveRenderPixelRatio({
        sourceRenderWidth: 200,
        sourceRenderHeight: 200,
        quadRenderWidth: 200,
        quadRenderHeight: 200,
        devicePixelRatio: 2,
      }),
    ).toBe(2);
  });

  it('bù độ nét khi source lớn hơn quad hiển thị', () => {
    expect(
      computePerspectiveRenderPixelRatio({
        sourceRenderWidth: 400,
        sourceRenderHeight: 200,
        quadRenderWidth: 200,
        quadRenderHeight: 200,
        devicePixelRatio: 1,
      }),
    ).toBe(2);
  });

  it('chặn trên bằng multiplier để không nổ bộ nhớ khi zoom sâu', () => {
    expect(
      computePerspectiveRenderPixelRatio({
        sourceRenderWidth: 10_000,
        sourceRenderHeight: 200,
        quadRenderWidth: 10,
        quadRenderHeight: 200,
        devicePixelRatio: 2,
      }),
    ).toBe(2 * MAX_LIVE_PERSPECTIVE_PIXEL_RATIO_MULTIPLIER);
  });
});

describe('buildPerspectiveSourceKey', () => {
  const base = {
    sourceWidth: 256,
    sourceHeight: 256,
    naturalWidth: 800,
    naturalHeight: 600,
    layoutKey: 'fill|center|a.png',
  };

  it('ổn định khi input không đổi — tránh re-upload texture mỗi frame', () => {
    expect(buildPerspectiveSourceKey(base)).toBe(buildPerspectiveSourceKey({ ...base }));
  });

  it('đổi khi layout đổi', () => {
    expect(buildPerspectiveSourceKey(base)).not.toBe(
      buildPerspectiveSourceKey({ ...base, layoutKey: 'fit|center|a.png' }),
    );
  });

  it('đổi khi source size đổi', () => {
    expect(buildPerspectiveSourceKey(base)).not.toBe(
      buildPerspectiveSourceKey({ ...base, sourceWidth: 512 }),
    );
  });
});
