import type { PathCommand } from '@makeit-pod/core/artwork/plugin/api';
import { describe, expect, it } from 'vitest';
import { buildDotPaths } from '@makeit-pod/core/artwork/layers/qrcode/engine/qr-dot-paths';
import { QrDotStyle } from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import { QR_DOT_OPTIONS } from '../ui/panel/qrcodeStyleOptions';

const M = 10;
const grid = (rows: string[]) => (col: number, row: number) => rows[row]?.[col] === '1';
const dots = (style: QrDotStyle, rows: string[]) =>
  buildDotPaths(Math.max(rows.length, ...rows.map((r) => r.length)), grid(rows), style, M, 0);
const count = (path: PathCommand[], type: PathCommand['type']) =>
  path.filter((c) => c.type === type).length;
/** Every outline point as "x,y" (rounded), to check where corners and notches land. */
const pointsAt = (path: PathCommand[]) =>
  path.flatMap((c) => ('x' in c ? [`${+c.x.toFixed(2)},${+c.y.toFixed(2)}`] : []));

describe('dot styles', () => {
  it('offers the 19 styles of the design, each once', () => {
    expect(QR_DOT_OPTIONS.map((o) => o.label)).toEqual([
      'Classic',
      'Rounded',
      'Soft Rounded',
      'Dots',
      'Mixed',
      'Organic',
      'Horizontal',
      'Vertical',
      'Pixel',
      'Angular',
      'Stars',
      'Diamonds',
      'Crosses',
      'Flowers',
      'Plus',
      'Rounded Plus',
      'Hearts',
      'Sparkles',
      'Squares',
    ]);
    expect(new Set(QR_DOT_OPTIONS.map((o) => o.value)).size).toBe(19);
    expect(Object.values(QrDotStyle)).toHaveLength(19);
  });

  it('draws every style with geometry for a lone module and a run', () => {
    for (const style of Object.values(QrDotStyle)) {
      expect(dots(style, ['1']).length).toBeGreaterThan(0);
      expect(dots(style, ['110', '010']).length).toBeGreaterThan(0);
    }
  });

  it('rounds exposed corners by a quarter module (Rounded) and leaves joins square', () => {
    // A lone module: four arcs of radius 2.5 → the top edge starts 2.5 in.
    const lone = dots(QrDotStyle.ROUNDED, ['1']);
    expect(count(lone, 'C')).toBe(4);
    expect(lone[0]).toEqual({ type: 'M', x: 2.5, y: 0 });
    // Two side by side: only the two outer corners of each are rounded.
    expect(count(dots(QrDotStyle.ROUNDED, ['11']), 'C')).toBe(4);
  });

  it('uses 0.375 for a lone module and 0.5 otherwise (Soft Rounded)', () => {
    expect(dots(QrDotStyle.EXTRA_ROUNDED, ['1'])[0]).toEqual({ type: 'M', x: 3.75, y: 0 });
    expect(dots(QrDotStyle.EXTRA_ROUNDED, ['11'])[0]).toEqual({ type: 'M', x: 5, y: 0 });
  });

  it('rounds only the top-left and bottom-right corners (Mixed, Organic)', () => {
    expect(count(dots(QrDotStyle.CLASSY, ['1']), 'C')).toBe(2);
    expect(dots(QrDotStyle.CLASSY_ROUNDED, ['1'])[0]).toEqual({ type: 'M', x: 7.5, y: 0 });
  });

  it('chamfers exposed corners by half a module (Pixel): a lone module is a diamond', () => {
    const points = pointsAt(dots(QrDotStyle.PIXEL, ['1']));
    for (const p of ['5,0', '10,5', '5,10', '0,5']) expect(points).toContain(p);
  });

  it('notches the free end of a run (Angular) and keeps other modules square', () => {
    // Right module of a pair: notch on its right side, pointing at its centre.
    const [left, right] = [dots(QrDotStyle.ANGULAR, ['10']), dots(QrDotStyle.ANGULAR, ['11'])];
    // 0.35 module deep, so the tip stays clear of the centre scanners sample.
    expect(pointsAt(left)).toHaveLength(4); // a lone module stays a plain square
    expect(pointsAt(right)).toContain('16.5,5');
    expect(pointsAt(right)).toContain('3.5,5');
  });

  it('joins each run into one capsule (Horizontal, Vertical)', () => {
    // Three modules in a row: one rounded rectangle, not three.
    expect(count(dots(QrDotStyle.HORIZONTAL, ['111']), 'M')).toBe(1);
    expect(count(dots(QrDotStyle.VERTICAL, ['111']), 'M')).toBe(3);
    expect(count(dots(QrDotStyle.VERTICAL, ['1', '1', '1']), 'M')).toBe(1);
  });

  it('draws one stand-alone glyph per module for glyph styles', () => {
    for (const style of [QrDotStyle.STARS, QrDotStyle.HEARTS, QrDotStyle.SQUARES]) {
      expect(count(dots(style, ['111']), 'M')).toBe(3);
    }
    // Rounded Plus is two crossing capsules per module.
    expect(count(dots(QrDotStyle.ROUNDED_PLUS, ['1']), 'M')).toBe(2);
  });

  it('keeps every glyph inside its module', () => {
    for (const style of Object.values(QrDotStyle)) {
      for (const c of dots(style, ['1'])) {
        if (!('x' in c)) continue;
        expect(c.x).toBeGreaterThanOrEqual(-0.2);
        expect(c.x).toBeLessThanOrEqual(M + 0.2);
        expect(c.y).toBeGreaterThanOrEqual(-0.2);
        expect(c.y).toBeLessThanOrEqual(M + 0.2);
      }
    }
  });
});
