import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fitLayerToLayoutContained } from '@/lib/artwork/fitLayerToLayout';

const mocks = vi.hoisted(() => ({
  updateLayerBounds: vi.fn(),
  commitCanvas: vi.fn(),
  found: null as unknown,
}));

vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: {
    getState: () => ({
      layoutItems: [],
      updateLayerBounds: mocks.updateLayerBounds,
      commitCanvas: mocks.commitCanvas,
    }),
  },
}));
vi.mock('@makeit-pod/core/artwork/queries/findLayerInLayouts', () => ({
  findLayerContextInLayout: () => mocks.found,
}));

const board = (width: number, height: number, ancestors: unknown[] = []) => ({
  board: { width, height },
  context: { ancestors, layer: { id: 'l1' } },
});

beforeEach(() => {
  mocks.updateLayerBounds.mockClear();
  mocks.commitCanvas.mockClear();
});

describe('fitLayerToLayoutContained', () => {
  it('aspect 1 gives the centred largest square (QR behaviour)', () => {
    mocks.found = board(1000, 600);
    fitLayerToLayoutContained('lay', 'l1', 1);
    expect(mocks.updateLayerBounds).toHaveBeenCalledWith('lay', 'l1', {
      xCoordinate: 200,
      yCoordinate: 0,
      width: 600,
      height: 600,
    });
    expect(mocks.commitCanvas).toHaveBeenCalledTimes(1);
  });

  it('a wide aspect fills the width and centres vertically', () => {
    mocks.found = board(800, 800);
    fitLayerToLayoutContained('lay', 'l1', 2);
    expect(mocks.updateLayerBounds).toHaveBeenCalledWith('lay', 'l1', {
      xCoordinate: 0,
      yCoordinate: 200,
      width: 800,
      height: 400,
    });
  });

  it('a tall aspect fills the height and centres horizontally', () => {
    mocks.found = board(800, 400);
    fitLayerToLayoutContained('lay', 'l1', 0.5);
    expect(mocks.updateLayerBounds).toHaveBeenCalledWith('lay', 'l1', {
      xCoordinate: 300,
      yCoordinate: 0,
      width: 200,
      height: 400,
    });
  });

  it('ignores group children, unknown layers and bad aspects', () => {
    mocks.found = board(800, 400, [{}]);
    fitLayerToLayoutContained('lay', 'l1', 1);
    mocks.found = null;
    fitLayerToLayoutContained('lay', 'l1', 1);
    mocks.found = board(800, 400);
    fitLayerToLayoutContained('lay', 'l1', 0);
    fitLayerToLayoutContained('lay', 'l1', Number.NaN);
    expect(mocks.updateLayerBounds).not.toHaveBeenCalled();
    expect(mocks.commitCanvas).not.toHaveBeenCalled();
  });
});
