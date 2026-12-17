import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Fragment, type ReactNode } from 'react';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { ARTWORK_MAX_ZOOM, ARTWORK_MIN_ZOOM } from '@/constants/artworkEditor.constants';
import {
  FIT_PADDING,
  computeWorldViewportRect,
  type WorldRect,
} from '@/lib/artwork/layerOutOfView';
import {
  checkArtworkOutOfView,
  focusContentIntoView,
  type ContentRef,
} from '@/hooks/artwork/editor/useArtworkOutOfViewToast';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';

const { toastMock, dismissMock } = vi.hoisted(() => ({
  toastMock: vi.fn(),
  dismissMock: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: Object.assign(toastMock, { dismiss: dismissMock }),
}));

const VIEWPORT = { width: 1200, height: 800 };
const TOAST_ID = 'artwork-layer-out-of-view';

/** Expected camera for the toast's zoom-to-fit Show action. */
function fitCameraFor(rect: WorldRect) {
  const availableW = Math.max(VIEWPORT.width - FIT_PADDING * 2, 1);
  const availableH = Math.max(VIEWPORT.height - FIT_PADDING * 2, 1);
  const zoom = Math.max(
    ARTWORK_MIN_ZOOM,
    Math.min(ARTWORK_MAX_ZOOM, Math.min(availableW / rect.width, availableH / rect.height)),
  );
  return {
    x: VIEWPORT.width / 2 - (rect.x + rect.width / 2) * zoom,
    y: VIEWPORT.height / 2 - (rect.y + rect.height / 2) * zoom,
    zoom,
  };
}

function makeLayout(layers: unknown[]): ArtworkLayoutItem {
  return {
    id: 'layout-1',
    name: 'Layout #1',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: {
      mode: 'transparent',
      customColorHex: '#000000',
      customOpacity: 100,
      customMode: 'solid',
      customGradient: {
        start: { color: '#FFFFFF', opacity: 100 },
        end: { color: '#000000', opacity: 100 },
      },
    },
    layers: layers as ArtworkLayoutItem['layers'],
  };
}

function seedStore(camera: { x: number; y: number; zoom: number }, layerIds: string[]) {
  const layers = layerIds.map((id, index) => ({
    ...createDefaultArtworkImageLayer({ x: 100 + index, y: 50 + index, zCoordinate: index + 1 }),
    id,
  }));
  const layout = makeLayout(layers);
  useArtworkEditorStore.setState({ camera, layoutItems: [layout] });
}

/** Refs matching how the hook watches content: every board plus its layers. */
function allContentRefs(layoutId: string, layerIds: readonly string[]): ContentRef[] {
  return [
    { kind: 'layout', id: layoutId },
    ...layerIds.map((id): ContentRef => ({ kind: 'layer', id })),
  ];
}

/** Asserts the out-of-view toast raised with the bold "Your content" message. */
function expectOutOfViewToast() {
  expect(toastMock).toHaveBeenCalledWith(
    expect.objectContaining({
      type: Fragment,
      props: expect.objectContaining({
        children: [
          expect.objectContaining({
            type: 'strong',
            props: expect.objectContaining({ children: 'Your content' }),
          }),
          ' is out of view',
        ],
      }),
    }),
    expect.objectContaining({
      id: TOAST_ID,
      action: expect.objectContaining({ label: 'Show' }),
    }),
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('checkArtworkOutOfView', () => {
  it('shows a toast when every board and layer is fully outside the viewport', () => {
    seedStore({ x: -10000, y: 0, zoom: 1 }, ['layer-1']);
    checkArtworkOutOfView(allContentRefs('layout-1', ['layer-1']), VIEWPORT);
    expectOutOfViewToast();
  });

  it('shows a toast when the only tracked content is fully outside', () => {
    seedStore({ x: -10000, y: 0, zoom: 1 }, ['layer-1']);
    checkArtworkOutOfView([{ kind: 'layer', id: 'layer-1' }], VIEWPORT);
    expectOutOfViewToast();
  });

  it('shows a toast when a board is fully outside the viewport', () => {
    seedStore({ x: -10000, y: 0, zoom: 1 }, []);
    checkArtworkOutOfView([{ kind: 'layout', id: 'layout-1' }], VIEWPORT);
    expectOutOfViewToast();
  });

  it('dismisses any toast while at least one piece of content is in view', () => {
    seedStore({ x: 0, y: 0, zoom: 1 }, ['layer-1']);
    checkArtworkOutOfView(allContentRefs('layout-1', ['layer-1']), VIEWPORT);
    expect(dismissMock).toHaveBeenCalledWith(TOAST_ID);
    expect(toastMock).not.toHaveBeenCalled();
  });

  it('does not toast a stray layer while its board is still in view', () => {
    seedStore({ x: 0, y: 0, zoom: 1 }, ['layer-1']);
    const layout = useArtworkEditorStore.getState().layoutItems[0];
    const layer = (layout.layers ?? [])[0] as SelectableArtworkLayer;
    useArtworkEditorStore.setState({
      layoutItems: [
        {
          ...layout,
          layers: [{ ...layer, xCoordinate: 20000, yCoordinate: 20000 }],
        },
      ],
    });
    checkArtworkOutOfView(allContentRefs('layout-1', ['layer-1']), VIEWPORT);
    expect(dismissMock).toHaveBeenCalledWith(TOAST_ID);
    expect(toastMock).not.toHaveBeenCalled();
  });

  it('dismisses any toast for an empty content list', () => {
    seedStore({ x: -10000, y: 0, zoom: 1 }, ['layer-1']);
    checkArtworkOutOfView([], VIEWPORT);
    expect(dismissMock).toHaveBeenCalledWith(TOAST_ID);
    expect(toastMock).not.toHaveBeenCalled();
  });

  it('ignores refs that do not resolve to any content', () => {
    seedStore({ x: -10000, y: 0, zoom: 1 }, ['layer-1']);
    checkArtworkOutOfView([{ kind: 'layer', id: 'missing-layer' }], VIEWPORT);
    expect(dismissMock).toHaveBeenCalledWith(TOAST_ID);
    expect(toastMock).not.toHaveBeenCalled();
  });

  it('does not toast the virtual canvas layout', () => {
    seedStore({ x: -10000, y: 0, zoom: 1 }, []);
    useArtworkEditorStore.setState({
      layoutItems: [
        {
          ...makeLayout([]),
          id: '__canvas__',
          name: 'Canvas',
          width: 0,
          height: 0,
          isCanvas: true,
        },
      ],
    });
    checkArtworkOutOfView([{ kind: 'layout', id: '__canvas__' }], VIEWPORT);
    expect(dismissMock).toHaveBeenCalledWith(TOAST_ID);
    expect(toastMock).not.toHaveBeenCalled();
  });
});

describe('toast "Show" action', () => {
  it('zooms to fit the out-of-view layer and dismisses the toast', () => {
    seedStore({ x: -10000, y: 0, zoom: 1 }, ['layer-1']);
    checkArtworkOutOfView([{ kind: 'layer', id: 'layer-1' }], VIEWPORT);

    const call = toastMock.mock.calls[0] as [ReactNode, { action?: { onClick?: () => void } }];
    call[1].action?.onClick?.();

    const camera = useArtworkEditorStore.getState().camera;
    const store = useArtworkEditorStore.getState();
    const layer = (store.layoutItems[0].layers ?? [])[0] as SelectableArtworkLayer;
    const aabb = {
      x: 100,
      y: 50,
      width: layer.width,
      height: layer.height,
    };
    expect(camera).toEqual(fitCameraFor(aabb));
    expect(dismissMock).toHaveBeenCalledWith(TOAST_ID);

    // After focusing, the layer must sit inside the new viewport.
    const vpRect = computeWorldViewportRect(camera, VIEWPORT);
    expect(aabb.x).toBeGreaterThanOrEqual(vpRect.x);
    expect(aabb.x + aabb.width).toBeLessThanOrEqual(vpRect.x + vpRect.width);
    expect(aabb.y).toBeGreaterThanOrEqual(vpRect.y);
    expect(aabb.y + aabb.height).toBeLessThanOrEqual(vpRect.y + vpRect.height);
  });

  it('zooms to fit an out-of-view board', () => {
    seedStore({ x: -10000, y: 0, zoom: 1 }, []);
    checkArtworkOutOfView([{ kind: 'layout', id: 'layout-1' }], VIEWPORT);

    const call = toastMock.mock.calls[0] as [ReactNode, { action?: { onClick?: () => void } }];
    call[1].action?.onClick?.();

    // Layout at 0,0 with size 500×500 should be zoomed to fit with padding.
    expect(useArtworkEditorStore.getState().camera).toEqual(
      fitCameraFor({ x: 0, y: 0, width: 500, height: 500 }),
    );
    expect(dismissMock).toHaveBeenCalledWith(TOAST_ID);
  });
});

describe('focusContentIntoView', () => {
  it('does nothing when no content is outside the viewport', () => {
    seedStore({ x: 0, y: 0, zoom: 1 }, ['layer-1']);
    focusContentIntoView([{ kind: 'layer', id: 'layer-1' }], VIEWPORT);
    expect(dismissMock).toHaveBeenCalledWith(TOAST_ID);
    expect(useArtworkEditorStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });
  });

  it('zooms to fit the union of multiple out-of-view layers', () => {
    seedStore({ x: -10000, y: 0, zoom: 1 }, ['layer-1', 'layer-2']);
    focusContentIntoView(
      [
        { kind: 'layer', id: 'layer-1' },
        { kind: 'layer', id: 'layer-2' },
      ],
      VIEWPORT,
    );

    const camera = useArtworkEditorStore.getState().camera;
    const store = useArtworkEditorStore.getState();
    const layers = (store.layoutItems[0].layers ?? []) as Array<{
      xCoordinate: number;
      yCoordinate: number;
      width: number;
      height: number;
    }>;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const layer of layers) {
      minX = Math.min(minX, layer.xCoordinate);
      minY = Math.min(minY, layer.yCoordinate);
      maxX = Math.max(maxX, layer.xCoordinate + layer.width);
      maxY = Math.max(maxY, layer.yCoordinate + layer.height);
    }
    expect(camera).toEqual(
      fitCameraFor({ x: minX, y: minY, width: maxX - minX, height: maxY - minY }),
    );
  });
});
