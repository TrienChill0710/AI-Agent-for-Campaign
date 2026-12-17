import { describe, expect, it } from 'vitest';
import { PRINT_AREA_MIN_SIZE } from '@makeit-pod/core/mockup/model/defaults';
import {
  encodePrintAreaTransformAtRotation,
  type PrintAreaTransformEncoding,
} from '@makeit-pod/core/mockup/transform/printAreaTransformEncoding';
import { applyPrintAreaResizeWithFixedSkew } from '../printAreaTransformEncoding';

const tan = (deg: number) => Math.tan((deg * Math.PI) / 180);

interface NodeAttrs extends PrintAreaTransformEncoding {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Phần tuyến tính của `R(rotation)·Skew(kx,ky)·S(sx,sy)` theo layout `m = [a,b,c,d]` của Konva. */
const linearOf = (e: PrintAreaTransformEncoding) => {
  const rad = (e.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const A = e.scaleX;
  const B = e.skewY * e.scaleX;
  const C = e.skewX * e.scaleY;
  const D = e.scaleY;
  return { a: cos * A - sin * B, b: sin * A + cos * B, c: cos * C - sin * D, d: sin * C + cos * D };
};

const makeNode = (attrs: NodeAttrs) => {
  const s = { ...attrs };
  return {
    attrs: s,
    x: () => s.x,
    y: () => s.y,
    width: () => s.width,
    height: () => s.height,
    setAttrs: (patch: Partial<NodeAttrs>) => Object.assign(s, patch),
    getTransform: () => {
      const { a, b, c, d } = linearOf(s);
      return { m: [a, b, c, d, s.x, s.y] };
    },
  };
};

/** Selection frame trong toạ độ scene: kích thước + gốc (góc min của hệ đã xoay). */
const frameInScene = (s: NodeAttrs) => {
  const toRotated = (x: number, y: number) => ({
    x: s.scaleX * x + s.skewX * s.scaleY * y,
    y: s.skewY * s.scaleX * x + s.scaleY * y,
  });
  const pts = [
    toRotated(0, 0),
    toRotated(s.width, 0),
    toRotated(s.width, s.height),
    toRotated(0, s.height),
  ];
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);

  const rad = (s.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  return {
    width: Math.max(...xs) - minX,
    height: Math.max(...ys) - minY,
    originX: s.x + minX * cos - minY * sin,
    originY: s.y + minX * sin + minY * cos,
  };
};

describe('encodePrintAreaTransformAtRotation', () => {
  const encodings: PrintAreaTransformEncoding[] = [
    { rotation: 0, scaleX: 1, scaleY: 1, skewX: 0, skewY: 0 },
    { rotation: 37, scaleX: 1.4, scaleY: 0.8, skewX: tan(30), skewY: 0 },
    { rotation: -112, scaleX: 1, scaleY: 1, skewX: 0, skewY: tan(28) },
    { rotation: 143, scaleX: -0.6, scaleY: 1, skewX: tan(20), skewY: tan(15) },
    { rotation: -12, scaleX: 1.3, scaleY: -0.8, skewX: tan(-33), skewY: tan(9) },
  ];

  it.each(encodings)('round-trip chính xác cho %j', (encoding) => {
    const back = encodePrintAreaTransformAtRotation(linearOf(encoding), encoding.rotation);
    expect(back).not.toBeNull();
    expect(back?.scaleX).toBeCloseTo(encoding.scaleX, 12);
    expect(back?.scaleY).toBeCloseTo(encoding.scaleY, 12);
    expect(back?.skewX).toBeCloseTo(encoding.skewX, 12);
    expect(back?.skewY).toBeCloseTo(encoding.skewY, 12);
    expect(back?.rotation).toBe(encoding.rotation);
  });

  it('giữ scaleX âm — Konva decompose() ép dương nên mã hoá lại thành xoay 180°', () => {
    const flipped = { rotation: 30, scaleX: -1, scaleY: 1, skewX: 0, skewY: 0 };
    const back = encodePrintAreaTransformAtRotation(linearOf(flipped), 30);
    expect(back?.scaleX).toBeCloseTo(-1, 12);
    expect(back?.scaleY).toBeCloseTo(1, 12);
  });

  it('giữ skewY — Konva decompose() dồn skewY vào rotation + skewX', () => {
    const withSkewY = { rotation: 0, scaleX: 1, scaleY: 1, skewX: 0, skewY: tan(35) };
    const back = encodePrintAreaTransformAtRotation(linearOf(withSkewY), 0);
    expect(back?.skewY).toBeCloseTo(tan(35), 12);
    expect(back?.skewX).toBeCloseTo(0, 12);
  });

  it('trả null khi suy biến', () => {
    expect(encodePrintAreaTransformAtRotation({ a: 0, b: 0, c: 0, d: 1 }, 0)).toBeNull();
    expect(encodePrintAreaTransformAtRotation({ a: 1, b: 0, c: 0, d: 0 }, 0)).toBeNull();
  });
});

describe('applyPrintAreaResizeWithFixedSkew', () => {
  const cases: Array<[string, NodeAttrs]> = [
    [
      'skewX, xoay 25°',
      // biome-ignore format: giữ một dòng cho dễ đối chiếu
      { x: 100, y: 50, width: 300, height: 200, rotation: 25, scaleX: 2, scaleY: 1, skewX: 2 * tan(30), skewY: 0 },
    ],
    [
      'skewY, xoay -70°',
      // biome-ignore format: giữ một dòng cho dễ đối chiếu
      { x: -40, y: 12, width: 300, height: 200, rotation: -70, scaleX: 1, scaleY: 1.5, skewX: 0, skewY: tan(28) / 1.5 },
    ],
    [
      'skewX + skewY, flip ngang',
      // biome-ignore format: giữ một dòng cho dễ đối chiếu
      { x: 7, y: 300, width: 420, height: 260, rotation: 143, scaleX: -0.6, scaleY: 1, skewX: 0.6 * tan(20), skewY: tan(15) / 0.6 },
    ],
    [
      'flip dọc, xoay âm',
      // biome-ignore format: giữ một dòng cho dễ đối chiếu
      { x: 500, y: -20, width: 180, height: 340, rotation: -12, scaleX: 1.3, scaleY: -0.8, skewX: (1.3 / 0.8) * tan(-33), skewY: (0.8 / 1.3) * tan(9) },
    ],
  ];

  it.each(cases)('%s — no-op khi thân đã lớn hơn min', (_name, attrs) => {
    const node = makeNode(attrs);
    const before = frameInScene(node.attrs);

    expect(applyPrintAreaResizeWithFixedSkew(node as never, { rotation: attrs.rotation })).toBe(
      true,
    );

    const after = frameInScene(node.attrs);
    expect(after.width).toBeCloseTo(before.width, 9);
    expect(after.height).toBeCloseTo(before.height, 9);
    expect(after.originX).toBeCloseTo(before.originX, 9);
    expect(after.originY).toBeCloseTo(before.originY, 9);

    // Skew của node được giữ nguyên, không bị ép về giá trị lúc transformstart.
    expect(node.attrs.skewX).toBeCloseTo(attrs.skewX, 12);
    expect(node.attrs.skewY).toBeCloseTo(attrs.skewY, 12);
    expect(node.attrs.rotation).toBeCloseTo(attrs.rotation, 12);
    expect(Math.sign(node.attrs.scaleX)).toBe(Math.sign(attrs.scaleX));
    expect(Math.sign(node.attrs.scaleY)).toBe(Math.sign(attrs.scaleY));
  });

  it('ghim rotation — Konva dồn skewY vào rotation, hàm này phải trả về góc chốt', () => {
    const node = makeNode({
      x: 0,
      y: 0,
      width: 300,
      height: 200,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      skewX: 0,
      skewY: tan(20),
    });

    applyPrintAreaResizeWithFixedSkew(node as never, { rotation: 0 });

    expect(node.attrs.rotation).toBe(0);
    expect(node.attrs.skewY).toBeCloseTo(tan(20), 12);
  });

  it('idempotent — chạy lại mỗi tick không tích luỹ sai số', () => {
    const [, attrs] = cases[2];
    const node = makeNode(attrs);
    const args = { rotation: attrs.rotation };

    applyPrintAreaResizeWithFixedSkew(node as never, args);
    const once = { ...node.attrs };
    applyPrintAreaResizeWithFixedSkew(node as never, args);
    applyPrintAreaResizeWithFixedSkew(node as never, args);

    for (const key of Object.keys(once) as Array<keyof NodeAttrs>) {
      expect(node.attrs[key]).toBeCloseTo(once[key], 10);
    }
  });

  it('thân nhỏ hơn min → kẹp ở min, giữ dấu lật', () => {
    const node = makeNode({
      x: 0,
      y: 0,
      width: 300,
      height: 200,
      rotation: 0,
      scaleX: -PRINT_AREA_MIN_SIZE / 300 / 4,
      scaleY: 1,
      skewX: 0,
      skewY: 0,
    });

    applyPrintAreaResizeWithFixedSkew(node as never, { rotation: 0 });

    expect(node.attrs.scaleX).toBeCloseTo(-PRINT_AREA_MIN_SIZE / 300, 12);
    expect(Math.sign(node.attrs.scaleX)).toBe(-1);
  });

  it.each([
    ['middle-right — ghim mép trái', 'middle-right', 'originX'],
    ['middle-left — ghim mép phải', 'middle-left', 'maxX'],
  ] as const)('%s', (_name, anchor, pinned) => {
    const attrs: NodeAttrs = {
      x: 0,
      y: 0,
      width: 300,
      height: 200,
      rotation: 0,
      scaleX: PRINT_AREA_MIN_SIZE / 300 / 4,
      scaleY: 1,
      skewX: 0,
      skewY: 0,
    };
    const node = makeNode(attrs);
    const before = frameInScene(node.attrs);

    applyPrintAreaResizeWithFixedSkew(node as never, { rotation: 0, anchor });

    const after = frameInScene(node.attrs);
    if (pinned === 'originX') {
      expect(after.originX).toBeCloseTo(before.originX, 9);
    } else {
      expect(after.originX + after.width).toBeCloseTo(before.originX + before.width, 9);
    }
  });
});
