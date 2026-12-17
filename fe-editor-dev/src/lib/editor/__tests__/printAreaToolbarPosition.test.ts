import { describe, expect, it } from 'vitest';
import { skewDegToKonva } from '@makeit-pod/core/shared/geometry/skew';
import {
  computePrintAreaToolbarStyle,
  type PrintAreaToolbarGeometry,
} from '../printAreaToolbarPosition';

const base: PrintAreaToolbarGeometry = {
  left: 100,
  top: 400,
  width: 150,
  height: 150,
  rotation: 0,
  scaleX: 1,
  scaleY: 1,
};

const leftOf = (g: PrintAreaToolbarGeometry, scale = 1) =>
  Number(computePrintAreaToolbarStyle(g, scale, 1000).left);

const topOf = (g: PrintAreaToolbarGeometry, scale = 1) =>
  Number(computePrintAreaToolbarStyle(g, scale, 1000).top);

describe('computePrintAreaToolbarStyle', () => {
  it('canh giữa theo bounding box khi không skew', () => {
    expect(leftOf(base)).toBeCloseTo(175, 6);
  });

  it('skew = 0 cho kết quả y hệt khi truyền skew tường minh', () => {
    expect(leftOf({ ...base, skewX: 0, skewY: 0 })).toBeCloseTo(leftOf(base), 6);
    expect(topOf({ ...base, skewX: 0, skewY: 0 })).toBeCloseTo(topOf(base), 6);
  });

  it('bám tâm frame khi skew ngang chứ không bám tâm rect gốc', () => {
    const skewed = { ...base, skewX: skewDegToKonva(45) };
    expect(leftOf(skewed)).toBeCloseTo(100 + 300 / 2, 6);
  });

  it('skew ngang không làm đổi vị trí dọc của toolbar', () => {
    const skewed = { ...base, skewX: skewDegToKonva(45) };
    expect(topOf(skewed)).toBeCloseTo(topOf(base), 6);
  });

  it('skew dọc đẩy mép trên của frame lên trên', () => {
    const skewed = { ...base, skewY: skewDegToKonva(-30) };
    expect(topOf(skewed)).toBeLessThan(topOf(base));
  });

  it('skew âm đối xứng với skew dương quanh tâm rect', () => {
    const pos = leftOf({ ...base, skewX: skewDegToKonva(30) });
    const neg = leftOf({ ...base, skewX: skewDegToKonva(-30) });
    expect((pos + neg) / 2).toBeCloseTo(175, 6);
  });

  it('không đè lên frame khi skew trái + xoay 45°', () => {
    const g = { ...base, rotation: 45, skewX: skewDegToKonva(-45) };
    const cos = Math.SQRT1_2;
    const frameTop = 400 + cos * (-150 + 0);
    expect(topOf(g)).toBeCloseTo(frameTop - 36, 6);
  });

  it.each([31, 45, 60, 80])('toolbar nằm trên mọi góc của frame khi xoay %i°', (rotation) => {
    const g = { ...base, rotation, skewX: skewDegToKonva(-40) };
    const rad = (rotation * Math.PI) / 180;
    const sin = Math.sin(rad);
    const cos = Math.cos(rad);
    const kx = skewDegToKonva(-40);
    const xs = [0, 150, 150 + kx * 150, kx * 150];
    const frameMinY = Math.min(
      ...[
        { x: Math.min(...xs), y: 0 },
        { x: Math.max(...xs), y: 0 },
        { x: Math.max(...xs), y: 150 },
        { x: Math.min(...xs), y: 150 },
      ].map((c) => 400 + c.x * sin + c.y * cos),
    );

    expect(topOf(g)).toBeLessThanOrEqual(frameMinY - 36);
  });

  it('kết hợp được skew với rotation', () => {
    const skewed = { ...base, rotation: 90, skewX: skewDegToKonva(45) };
    expect(leftOf(skewed)).toBeCloseTo(100 - 150 / 2, 6);
  });
});
