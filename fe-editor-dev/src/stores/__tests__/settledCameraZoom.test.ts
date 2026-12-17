import { beforeEach, describe, expect, it } from 'vitest';
import { selectSettledCameraZoom, useArtworkEditorStore } from '@/stores/artworkEditorStore';

const settled = () => selectSettledCameraZoom(useArtworkEditorStore.getState());

describe('selectSettledCameraZoom', () => {
  beforeEach(() => {
    useArtworkEditorStore.setState({ camera: { x: 0, y: 0, zoom: 1 }, isCameraAnimating: false });
  });

  it('follows the live zoom while no camera animation runs', () => {
    useArtworkEditorStore.getState().setCamera({ x: 10, y: 20, zoom: 0.5 });
    expect(settled()).toBe(0.5);
  });

  it('holds the zoom the animation started from until it ends', () => {
    const { setCamera, setIsCameraAnimating } = useArtworkEditorStore.getState();
    setCamera({ x: 0, y: 0, zoom: 0.8 });
    setIsCameraAnimating(true);
    setCamera({ x: 5, y: 5, zoom: 0.6 });
    setCamera({ x: 9, y: 9, zoom: 0.4 });
    expect(settled()).toBe(0.8);

    setIsCameraAnimating(false);
    expect(settled()).toBe(0.4);
  });

  it('does not notify zoom subscribers on animation frames', () => {
    const { setCamera, setIsCameraAnimating } = useArtworkEditorStore.getState();
    setIsCameraAnimating(true);
    const seen: number[] = [];
    let last = settled();
    const unsubscribe = useArtworkEditorStore.subscribe((state) => {
      const next = selectSettledCameraZoom(state);
      if (next !== last) seen.push(next);
      last = next;
    });
    for (let step = 1; step <= 24; step += 1) setCamera({ x: 0, y: 0, zoom: 1 - step * 0.02 });
    setIsCameraAnimating(false);
    unsubscribe();
    expect(seen).toEqual([1 - 24 * 0.02]);
  });
});
