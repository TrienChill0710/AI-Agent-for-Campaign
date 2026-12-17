import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ArtworkTextSelectionChrome from '@/components/artwork/editor/layers/text/ArtworkTextSelectionChrome';

type Drawn = { kind: string; x?: number; y?: number; width?: number; points?: number[] };
const drawn: Drawn[] = [];

vi.mock('react-konva', () => {
  const record = (kind: string) => (props: Drawn & { children?: React.ReactNode }) => {
    drawn.push({ kind, x: props.x, y: props.y, width: props.width, points: props.points });
    return props.children ?? null;
  };
  return {
    Group: record('Group'),
    Circle: record('Circle'),
    Rect: record('Rect'),
    Line: record('Line'),
  };
});
vi.mock('@/components/artwork/editor/chrome/RotateHandle', () => ({ default: () => null }));

const draw = (props: Partial<React.ComponentProps<typeof ArtworkTextSelectionChrome>>) => {
  drawn.length = 0;
  render(
    <ArtworkTextSelectionChrome
      frameWidth={200}
      frameHeight={200}
      rotation={0}
      rotateIcon={null}
      zoom={1}
      {...props}
    />,
  );
  return {
    corners: drawn
      .filter((node) => node.kind === 'Circle')
      .map(({ x = 0, y = 0 }) => [x + 0, y + 0]), // -0 and 0 draw alike,
    edges: drawn.filter((node) => node.kind === 'Rect'),
    frame: drawn.find((node) => node.kind === 'Line'),
  };
};

describe('ArtworkTextSelectionChrome frame', () => {
  it('draws the box itself, with edge handles, by default', () => {
    const { corners, edges, frame } = draw({});
    expect(corners).toEqual([
      [0, 0],
      [200, 0],
      [0, 200],
      [200, 200],
    ]);
    expect(edges).toHaveLength(4);
    expect({ ...frame, x: (frame?.x ?? 0) + 0, y: (frame?.y ?? 0) + 0 }).toMatchObject({
      x: 0,
      y: 0,
      points: [0, 0, 200, 0, 200, 200, 0, 200],
    });
  });

  it('draws the frame a screen gap outside the box, corners only (star map)', () => {
    const { corners, edges, frame } = draw({ showEdgeHandles: false, framePadding: 10, zoom: 2 });
    expect(corners).toEqual([
      [-5, -5],
      [205, -5],
      [-5, 205],
      [205, 205],
    ]);
    expect(edges).toHaveLength(0);
    expect(frame).toMatchObject({ x: -5, y: -5, points: [0, 0, 210, 0, 210, 210, 0, 210] });
  });
});
