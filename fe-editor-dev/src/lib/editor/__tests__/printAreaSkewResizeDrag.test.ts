import { describe, expect, it } from 'vitest';
import { PRINT_AREA_MIN_SIZE } from '@makeit-pod/core/mockup/model/defaults';
import {
  createPrintAreaSkewResizeDrag,
  resolvePrintAreaSkewResizeDrag,
} from '../printAreaSkewResizeDrag';

const tan = (deg: number) => Math.tan((deg * Math.PI) / 180);

interface Attrs {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  skewX: number;
  skewY: number;
}

const makeNode = (attrs: Attrs) => {
  const s = { ...attrs };
  return {
    attrs: s,
    x: () => s.x,
    y: () => s.y,
    width: () => s.width,
    height: () => s.height,
    rotation: () => s.rotation,
    scaleX: () => s.scaleX,
    scaleY: () => s.scaleY,
    skewX: () => s.skewX,
    skewY: () => s.skewY,
    setAttrs: (patch: Partial<Attrs>) => Object.assign(s, patch),
  };
};

const frameOf = (s: Attrs) => {
  const rad = (s.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const u = s.scaleX * s.width;
  const v = s.scaleY * s.height;
  const pts = [
    { x: 0, y: 0 },
    { x: u, y: s.skewY * u },
    { x: u + s.skewX * v, y: s.skewY * u + v },
    { x: s.skewX * v, y: v },
  ].map((p) => ({
    x: s.x + p.x * cos - p.y * sin,
    y: s.y + p.x * sin + p.y * cos,
  }));
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
};

describe('resize theo khung bao', () => {
  it('middle-left với skewX 45°: mép khung bám con trỏ 1:1, chạm mép kia rồi xuyên qua', () => {
    const node = makeNode({
      x: 0,
      y: 0,
      width: 300,
      height: 200,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      skewX: tan(45),
      skewY: 0,
    });

    const f0 = frameOf(node.attrs);
    const pinnedRight = f0.maxX;
    const drag = createPrintAreaSkewResizeDrag(node as never, 'middle-left', {
      x: f0.minX,
      y: 100,
    });
    expect(drag).not.toBeNull();
    if (!drag) return;

    // Sàn của drag là kích thước thân, quy ra bề rộng khung nhỏ nhất đạt được.
    const minFrameW = ((f0.maxX - f0.minX) * PRINT_AREA_MIN_SIZE) / 300 + 1e-9;

    let touched = false;
    let crossed = false;

    for (let i = 0; i <= 200; i++) {
      const px = f0.minX + i * 4;
      node.setAttrs(resolvePrintAreaSkewResizeDrag(drag, { x: px, y: 100 }));
      const f = frameOf(node.attrs);

      // Mép được kéo luôn nằm đúng con trỏ, mép đối diện đứng yên — kể cả sau khi lật.
      expect(Math.abs(f.minX - Math.min(px, pinnedRight))).toBeLessThanOrEqual(minFrameW);
      expect(Math.abs(f.maxX - Math.max(px, pinnedRight))).toBeLessThanOrEqual(minFrameW);

      // Kéo ngang không đụng chiều dọc.
      expect(f.minY).toBeCloseTo(f0.minY, 6);
      expect(f.maxY).toBeCloseTo(f0.maxY, 6);

      if (f.maxX - f.minX <= minFrameW + 1e-9) touched = true;
      if (px > pinnedRight) crossed = true;
    }

    expect(touched).toBe(true);
    expect(crossed).toBe(true);
  });

  it('kéo ngang co cả phần nghiêng: skewX giảm cùng bề rộng khung', () => {
    const node = makeNode({
      x: 0,
      y: 0,
      width: 150,
      height: 150,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      skewX: tan(45),
      skewY: 0,
    });

    const f0 = frameOf(node.attrs);
    expect(f0.maxX - f0.minX).toBeCloseTo(300, 6);

    const drag = createPrintAreaSkewResizeDrag(node as never, 'middle-right', {
      x: f0.maxX,
      y: 75,
    });
    if (!drag) return;

    node.setAttrs(resolvePrintAreaSkewResizeDrag(drag, { x: f0.minX + 50, y: 75 }));
    const f = frameOf(node.attrs);

    expect(f.maxX - f.minX).toBeCloseTo(50, 6);
    expect(f.maxY - f.minY).toBeCloseTo(150, 6);
    // Thân 25, nghiêng 25 → góc hiển thị atan(25/150).
    expect(node.attrs.scaleX * node.attrs.width).toBeCloseTo(25, 6);
    expect(node.attrs.skewX * node.attrs.scaleY * node.attrs.height).toBeCloseTo(25, 6);
  });

  it('kéo dọc không đổi bề rộng khung', () => {
    const node = makeNode({
      x: 0,
      y: 0,
      width: 150,
      height: 150,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      skewX: tan(45),
      skewY: 0,
    });

    const f0 = frameOf(node.attrs);
    const drag = createPrintAreaSkewResizeDrag(node as never, 'bottom-center', {
      x: 150,
      y: f0.maxY,
    });
    if (!drag) return;

    for (const y of [150, 120, 90, 60, 30]) {
      node.setAttrs(resolvePrintAreaSkewResizeDrag(drag, { x: 150, y }));
      const f = frameOf(node.attrs);
      expect(f.maxX - f.minX).toBeCloseTo(300, 6);
      expect(f.minX).toBeCloseTo(f0.minX, 6);
      expect(f.maxY - f.minY).toBeCloseTo(y, 6);
    }
  });

  it('kéo góc giữ tỉ lệ và giữ nguyên skew, xoay 30°, đã lật ngang', () => {
    const node = makeNode({
      x: 40,
      y: -10,
      width: 300,
      height: 200,
      rotation: 30,
      scaleX: -1,
      scaleY: 1,
      skewX: tan(20),
      skewY: tan(10),
    });

    const skewX0 = node.attrs.skewX;
    const skewY0 = node.attrs.skewY;
    const f0 = frameOf(node.attrs);
    const ratio0 = (f0.maxX - f0.minX) / (f0.maxY - f0.minY);

    const drag = createPrintAreaSkewResizeDrag(node as never, 'bottom-right', { x: 0, y: 0 });
    expect(drag).not.toBeNull();
    if (!drag) return;

    for (let i = 0; i <= 120; i++) {
      node.setAttrs(resolvePrintAreaSkewResizeDrag(drag, { x: -i * 4, y: -i * 4 }));
      const f = frameOf(node.attrs);
      expect((f.maxX - f.minX) / (f.maxY - f.minY)).toBeCloseTo(ratio0, 6);
      expect(node.attrs.skewX).toBeCloseTo(skewX0, 9);
      expect(node.attrs.skewY).toBeCloseTo(skewY0, 9);
    }
  });
});
