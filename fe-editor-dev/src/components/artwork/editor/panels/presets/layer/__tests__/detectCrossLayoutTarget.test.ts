import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { detectCrossLayoutTarget } from '../layerUtils';

interface RectLike {
  top: number;
  height: number;
  bottom: number;
}

const rects = new Map<string, RectLike>();
const scrollRect = { top: 0, bottom: 1000, height: 1000 };

function mockRow(id: string, top: number, height = 30) {
  rects.set(id, { top, height, bottom: top + height });
}

function makeLayout(id: string, layerIds: string[]): ArtworkLayoutItem {
  return {
    id,
    name: id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers: layerIds.map((lid) => ({ id: lid }) as unknown as ArtworkPersistedLayer),
  };
}

const scrollContainer = {
  getBoundingClientRect: () => scrollRect,
  scrollTop: 0,
} as unknown as HTMLDivElement;

// Bố cục DOM giả lập (không backgroundLayerId → detect dùng chính layout id
// làm bg row):
//   layout-1 (source): header ở y=0..36, row l1 ở y=40..70
//   layout-2 (target): header ở y=80..116, row l2 ở y=120..150
const layouts = [makeLayout('layout-1', ['l1']), makeLayout('layout-2', ['l2'])];

beforeEach(() => {
  rects.clear();
  mockRow('layout-1', 0, 36);
  mockRow('l1', 40);
  mockRow('layout-2', 80, 36);
  mockRow('l2', 120);
  vi.spyOn(document, 'querySelector').mockImplementation((sel) => {
    const id = sel.match(/data-id="([^"]+)"/)?.[1];
    const r = id ? rects.get(id) : undefined;
    if (!r) return null;
    return { getBoundingClientRect: () => r } as unknown as Element;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('detectCrossLayoutTarget', () => {
  it('returns the target layout when the pointer is deep inside it', () => {
    const target = detectCrossLayoutTarget('layout-1', 130, scrollContainer, layouts);

    expect(target?.layoutId).toBe('layout-2');
    expect(target?.insertIndex).toBe(0);
    expect(target?.indicatorTop).toBeGreaterThanOrEqual(0);
  });

  it('returns null while the pointer is still inside the source layout', () => {
    // y=60 nằm trong vùng layout-1 (header +1 row) — layout-2 chưa vào vùng
    // (biên trên cách > 10px) nên không layout nào được chọn.
    expect(detectCrossLayoutTarget('layout-1', 60, scrollContainer, layouts)).toBeNull();
  });

  it('returns null inside the 10px entry dead-zone strip of a layout', () => {
    // Đỉnh layout-2 ở y=80; dải [80, 90) là dead-zone (phải đi sâu ≥ 10px) —
    // CROSS_LAYOUT_EDGE_MARGIN.
    expect(detectCrossLayoutTarget('layout-1', 85, scrollContainer, layouts)).toBeNull();
    // Ngược lại, đi sâu hơn 10px thì detect được.
    expect(detectCrossLayoutTarget('layout-1', 95, scrollContainer, layouts)?.layoutId).toBe(
      'layout-2',
    );
  });

  it('returns null when the pointer is outside the scroll container', () => {
    expect(detectCrossLayoutTarget('layout-1', 1100, scrollContainer, layouts)).toBeNull();
  });
});
