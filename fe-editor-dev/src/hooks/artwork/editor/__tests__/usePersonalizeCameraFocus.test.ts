import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import {
  resolvePersonalizeExitCamera,
  resolvePersonalizeFocusCamera,
  usePersonalizeCameraFocus,
  useSharedLayerPickCameraFocus,
} from '@/hooks/artwork/editor/usePersonalizeCameraFocus';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const viewport = { width: 1440, height: 900 };
const bounds = { x: 0, y: -28, width: 1082, height: 592 };
const rightInset = 289;

describe('resolvePersonalizeFocusCamera', () => {
  it('centers the board and preview in the region left of the property panel and keeps the zoom', () => {
    const camera = resolvePersonalizeFocusCamera({
      camera: { x: 20, y: 30, zoom: 1 },
      viewport,
      rightInset,
      bounds,
    });
    expect(camera).toEqual({ x: 1151 / 2 - 541, y: 450 - 268, zoom: 1 });
  });

  it('zooms out when the board and preview do not fit beside the panel at the current zoom', () => {
    const camera = resolvePersonalizeFocusCamera({
      camera: { x: 0, y: 0, zoom: 2 },
      viewport,
      rightInset,
      bounds,
    });
    expect(camera.zoom).toBeCloseTo((1151 - 48) / 1082);
    expect(camera.x).toBeCloseTo(1151 / 2 - 541 * camera.zoom);
    expect(camera.y).toBeCloseTo(450 - 268 * camera.zoom);
  });
});

describe('resolvePersonalizeFocusCamera — left inset', () => {
  it('centers the board in the region between the left tool panel and the right panel', () => {
    const camera = resolvePersonalizeFocusCamera({
      camera: { x: 0, y: 0, zoom: 1 },
      viewport,
      leftInset: 352,
      rightInset,
      bounds: { x: 0, y: 0, width: 500, height: 500 },
    });
    const regionWidth = 1440 - 352 - 289;
    expect(camera).toEqual({ x: 352 + regionWidth / 2 - 250, y: 450 - 250, zoom: 1 });
  });

  it('fits the board to the narrowed region when the current zoom is too large', () => {
    const camera = resolvePersonalizeFocusCamera({
      camera: { x: 0, y: 0, zoom: 3 },
      viewport,
      leftInset: 352,
      rightInset,
      bounds: { x: 0, y: 0, width: 500, height: 100 },
    });
    expect(camera.zoom).toBeCloseTo((1440 - 352 - 289 - 48) / 500);
  });
});

describe('resolvePersonalizeExitCamera', () => {
  it('centers the board in the whole viewport without changing the zoom', () => {
    const camera = resolvePersonalizeExitCamera({
      camera: { x: 20, y: 30, zoom: 0.5 },
      viewport,
      bounds: { x: 100, y: 200, width: 500, height: 400 },
    });
    expect(camera).toEqual({ x: 720 - 350 * 0.5, y: 450 - 400 * 0.5, zoom: 0.5 });
  });
});

function rect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  };
}

describe('usePersonalizeCameraFocus', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('flags the animation, ignores a frame timestamp older than the effect, and settles on the target', () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb));
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const viewport = document.createElement('div');
    viewport.getBoundingClientRect = () => rect(0, 0, 1440, 900);
    const panel = document.createElement('aside');
    panel.setAttribute('data-panel', '');
    panel.getBoundingClientRect = () => rect(1151, 80, 273, 700);
    const preview = document.createElement('div');
    preview.setAttribute('data-buyer-preview', '');
    Object.defineProperty(preview, 'offsetWidth', { value: 558 });
    Object.defineProperty(preview, 'offsetHeight', { value: 594 });
    const card = document.createElement('div');
    card.setAttribute('data-panel', '');
    card.getBoundingClientRect = () => rect(1300, 100, 558, 600);
    preview.appendChild(card);
    viewport.append(panel, preview);
    document.body.appendChild(viewport);
    const board: ArtworkLayoutItem = {
      id: 'layout-1',
      name: 'layout-1',
      xCoordinate: 0,
      yCoordinate: 0,
      width: 500,
      height: 500,
      zCoordinate: 1,
      hidden: false,
      locked: false,
      background: { ...DEFAULT_LAYOUT_BACKGROUND },
    };
    useArtworkEditorStore.setState({
      layoutItems: [board],
      camera: { x: 900, y: 100, zoom: 1 },
      buyerPreviewOrigin: { x: 524, y: 0 },
    });
    const store = () => useArtworkEditorStore.getState();

    renderHook(() =>
      usePersonalizeCameraFocus(
        { layerKind: 'image', mediaKind: 'dynamic-image', layoutId: 'layout-1', layerId: 'img' },
        { current: viewport },
      ),
    );
    expect(store().isCameraAnimating).toBe(true);
    expect(frames).toHaveLength(1);

    const first = performance.now() - 80;
    act(() => frames[0](first));
    expect(store().camera).toEqual({ x: 900, y: 100, zoom: 1 });
    expect(store().isCameraAnimating).toBe(true);

    act(() => frames[1](first + 1000));
    expect(store().camera).toEqual({ x: 1151 / 2 - 541, y: 152 + 748 / 2 - 297, zoom: 1 });
    expect(store().isCameraAnimating).toBe(false);
    expect(frames).toHaveLength(2);
  });

  it('centers the active board in the whole viewport at the current zoom when the mode exits', () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb));
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const viewport = document.createElement('div');
    viewport.getBoundingClientRect = () => rect(0, 0, 1440, 900);
    const panel = document.createElement('aside');
    panel.setAttribute('data-panel', '');
    panel.getBoundingClientRect = () => rect(1151, 80, 273, 700);
    viewport.append(panel);
    document.body.appendChild(viewport);
    const board: ArtworkLayoutItem = {
      id: 'layout-1',
      name: 'layout-1',
      xCoordinate: 100,
      yCoordinate: 200,
      width: 500,
      height: 400,
      zCoordinate: 1,
      hidden: false,
      locked: false,
      background: { ...DEFAULT_LAYOUT_BACKGROUND },
    };
    useArtworkEditorStore.setState({
      layoutItems: [board],
      activeLayoutId: 'layout-1',
      camera: { x: 900, y: 100, zoom: 0.5 },
      buyerPreviewOrigin: null,
    });
    const store = () => useArtworkEditorStore.getState();

    const { rerender } = renderHook(
      ({ mode }) => usePersonalizeCameraFocus(mode, { current: viewport }),
      {
        initialProps: {
          mode: {
            layerKind: 'image',
            mediaKind: 'dynamic-image',
            layoutId: 'layout-1',
            layerId: 'img',
          } as ArtworkPersonalizeMode | null,
        },
      },
    );
    expect(frames).toHaveLength(0);
    expect(store().isCameraAnimating).toBe(false);

    rerender({ mode: null });
    expect(store().isCameraAnimating).toBe(true);
    expect(frames).toHaveLength(1);

    const first = performance.now();
    act(() => frames[0](first));
    act(() => frames[1](first + 1000));
    expect(store().camera).toEqual({ x: 720 - 350 * 0.5, y: 450 - 400 * 0.5, zoom: 0.5 });
    expect(store().isCameraAnimating).toBe(false);
    expect(frames).toHaveLength(2);
  });

  it('centers the picked board between the side panels when pick mode starts', () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb));
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const viewport = document.createElement('div');
    viewport.getBoundingClientRect = () => rect(0, 0, 1440, 900);
    const pickPanel = document.createElement('section');
    pickPanel.setAttribute('data-panel', '');
    pickPanel.getBoundingClientRect = () => rect(92, 80, 260, 700);
    const rightPanel = document.createElement('aside');
    rightPanel.setAttribute('data-panel', '');
    rightPanel.getBoundingClientRect = () => rect(1151, 80, 273, 700);
    viewport.append(pickPanel, rightPanel);
    document.body.appendChild(viewport);
    const board: ArtworkLayoutItem = {
      id: 'layout-1',
      name: 'layout-1',
      xCoordinate: 100,
      yCoordinate: 200,
      width: 500,
      height: 400,
      zCoordinate: 1,
      hidden: false,
      locked: false,
      background: { ...DEFAULT_LAYOUT_BACKGROUND },
    };
    useArtworkEditorStore.setState({
      layoutItems: [board],
      activeLayoutId: 'layout-1',
      camera: { x: 900, y: 100, zoom: 1 },
      buyerPreviewOrigin: null,
    });
    const store = () => useArtworkEditorStore.getState();

    const { rerender } = renderHook(
      ({ layoutId }) => useSharedLayerPickCameraFocus(layoutId, { current: viewport }),
      { initialProps: { layoutId: null as string | null } },
    );
    expect(frames).toHaveLength(0);

    rerender({ layoutId: 'layout-1' });
    expect(store().isCameraAnimating).toBe(true);
    const first = performance.now();
    act(() => frames[0](first));
    act(() => frames[1](first + 1000));

    const regionWidth = 1440 - 352 - 289;
    expect(store().camera).toEqual({ x: 352 + regionWidth / 2 - 350, y: 450 - 400, zoom: 1 });
    expect(store().isCameraAnimating).toBe(false);

    rerender({ layoutId: null });
    act(() => frames[2](first + 2000));
    act(() => frames[3](first + 3000));
    expect(store().camera).toEqual({ x: 720 - 350, y: 450 - 400, zoom: 1 });
  });
});
