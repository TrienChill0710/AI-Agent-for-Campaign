import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import BuyerPreviewLayoutStage from '../BuyerPreviewLayoutStage';
import type { BakedBuyerPreview } from '../useBakedBuyerPreview';

let baked: BakedBuyerPreview = { canvas: null, hasError: false };

vi.mock('../useBakedBuyerPreview', () => ({ useBakedBuyerPreview: () => baked }));
vi.mock('../useMountAfterCameraSettles', () => ({ useMountAfterCameraSettles: () => true }));

const layout = { id: 'board', width: 100, height: 100, layers: [] } as unknown as ArtworkLayoutItem;

function draw(preview: BakedBuyerPreview) {
  baked = preview;
  return render(<BuyerPreviewLayoutStage layout={layout} layers={[]} />);
}

const skeleton = (container: HTMLElement) => container.querySelector('.animate-pulse');

describe('BuyerPreviewLayoutStage', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  it('shows a skeleton until the first bake lands', () => {
    const { container } = draw({ canvas: null, hasError: false });

    expect(skeleton(container)).not.toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('drops the skeleton once a picture is baked', () => {
    const { container } = draw({ canvas: document.createElement('canvas'), hasError: false });

    expect(skeleton(container)).toBeNull();
  });

  it('says the preview could not be drawn when the first bake fails', () => {
    const { container } = draw({ canvas: null, hasError: true });

    expect(skeleton(container)).toBeNull();
    expect(screen.getByRole('status').textContent).toBe("Preview couldn't be drawn");
  });

  it('keeps the earlier picture and says it could not update when a later bake fails', () => {
    draw({ canvas: document.createElement('canvas'), hasError: true });

    expect(screen.getByRole('status').textContent).toBe("Preview couldn't update");
  });
});
