import type Konva from 'konva';
import { describe, expect, it } from 'vitest';
import { findTransformerResizeAnchorAt } from '../printAreaTransformerOverlayAnchors';

type Pt = { x: number; y: number };

const makeTransformer = (positions: Record<string, Pt>) =>
  ({
    findOne: (selector: string) => {
      const name = selector.slice(1);
      const p = positions[name];
      if (!p) return null;
      return { name: () => name, getAbsolutePosition: () => p };
    },
  }) as unknown as Konva.Transformer;

const boxAnchors = (left: number, top: number, w: number, h: number): Record<string, Pt> => ({
  'top-left': { x: left, y: top },
  'top-center': { x: left + w / 2, y: top },
  'top-right': { x: left + w, y: top },
  'middle-left': { x: left, y: top + h / 2 },
  'middle-right': { x: left + w, y: top + h / 2 },
  'bottom-left': { x: left, y: top + h },
  'bottom-center': { x: left + w / 2, y: top + h },
  'bottom-right': { x: left + w, y: top + h },
});

const nameAt = (positions: Record<string, Pt>, point: Pt) =>
  findTransformerResizeAnchorAt(makeTransformer(positions), point)?.name();

describe('findTransformerResizeAnchorAt', () => {
  const anchors = boxAnchors(100, 200, 300, 150);

  it.each(Object.keys(anchors))('khớp đúng anchor %s khi handle trùng vị trí', (name) => {
    expect(nameAt(anchors, anchors[name])).toBe(name);
  });

  it('vẫn khớp đúng khi Transformer có padding đẩy anchor ra ngoài', () => {
    const padded = boxAnchors(100 - 8, 200 - 8, 300 + 16, 150 + 16);
    expect(nameAt(padded, anchors['top-left'])).toBe('top-left');
    expect(nameAt(padded, anchors['middle-right'])).toBe('middle-right');
  });

  it('phân biệt được anchor cạnh và anchor góc trên print area nhỏ nhất', () => {
    const tiny = boxAnchors(0, 0, 10, 10);
    expect(nameAt(tiny, tiny['top-center'])).toBe('top-center');
    expect(nameAt(tiny, tiny['top-left'])).toBe('top-left');
  });

  it('bám vị trí chứ không bám tên khi Konva mã hoá lại flip thành xoay 180 độ', () => {
    const reflected = boxAnchors(100, 200, 300, 150);
    const grabbed = reflected['bottom-right'];

    // Handle overlay ở góc dưới-phải phải lái đúng anchor đang được vẽ ở đó,
    // dù cách mã hoá flip có đổi tên anchor đó thành gì đi nữa.
    expect(nameAt(reflected, grabbed)).toBe('bottom-right');
    expect(nameAt(reflected, reflected['top-left'])).not.toBe('bottom-right');
  });

  it('trả null khi Transformer chưa dựng anchor nào', () => {
    expect(findTransformerResizeAnchorAt(makeTransformer({}), { x: 0, y: 0 })).toBeNull();
  });
});
