import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import toast from '@/components/system/Toast/Toast';
import {
  CANVAS_SURFACE_PROPS,
  useArtworkFileImport,
} from '@/hooks/artwork/editor/useArtworkFileImport';
import { UNSUPPORTED_IMPORT_FILE_MESSAGE } from '@/lib/artwork/fileImportValidation';
import { PLACEHOLDER_CANVAS_SRC } from '@/lib/artwork/imageInsertion';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  isArtworkImageLayer,
  type ArtworkImageLayer,
} from '@makeit-pod/core/artwork/layers/image/schema';
import {
  isArtworkVectorLayer,
  type ArtworkVectorLayer,
} from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';

const mocks = vi.hoisted(() => ({
  uploadTestImage: vi.fn(),
  uploadVector: vi.fn(),
  deleteVector: vi.fn(),
  validateUploadFile: vi.fn(),
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));
vi.mock('@/hooks/artwork/editor/useArtworkVectorAssets', () => ({
  useArtworkVectorAssets: () => ({
    uploadVector: mocks.uploadVector,
    deleteVector: mocks.deleteVector,
  }),
}));
vi.mock('@/lib/artwork/assets/uploadTestImage', () => ({
  uploadTestImage: mocks.uploadTestImage,
}));
vi.mock('@/lib/artwork/imageSource', () => ({
  normaliseImageFile: async (file: File) => ({ file }),
  inspectImageSource: async () => ({ width: 200, height: 100 }),
}));
vi.mock('@/lib/artwork/vectorSource', () => ({
  normaliseVectorFile: async () => null,
  inspectVectorSource: async () => ({ size: { width: 120, height: 60 } }),
}));
vi.mock('@/utils/uploadValidation.util', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/uploadValidation.util')>()),
  validateUploadFile: mocks.validateUploadFile,
}));

const IMAGE_URL = 'https://cdn.test/photo.png';
const VECTOR_URL = 'https://cdn.test/logo.svg';
const VIEWPORT_SIZE = { width: 1000, height: 800 };

const layout = (id: string, xCoordinate: number): ArtworkLayoutItem => ({
  id,
  name: id,
  xCoordinate,
  yCoordinate: 0,
  width: 500,
  height: 500,
  zCoordinate: 1,
  hidden: false,
  locked: false,
  background: { ...DEFAULT_LAYOUT_BACKGROUND },
  layers: [],
});

const png = (name = 'photo.png') => new File(['png'], name, { type: 'image/png' });
const svg = (name = 'logo.svg') => new File(['<svg/>'], name, { type: 'image/svg+xml' });
const text = () => new File(['hello'], 'notes.txt', { type: 'text/plain' });

type MediaLayer = ArtworkImageLayer | ArtworkVectorLayer;

const store = () => useArtworkEditorStore.getState();
const boards = () => store().layoutItems.filter((item) => !item.isCanvas);
const layersOf = (layoutId: string) =>
  (boards().find((item) => item.id === layoutId)?.layers ?? []) as MediaLayer[];
const hoverIdOf = (layoutId: string) => {
  const board = boards().find((item) => item.id === layoutId);
  return String(board?.id);
};
const centreOf = (layer: MediaLayer) => ({
  x: layer.xCoordinate + layer.width / 2,
  y: layer.yCoordinate + layer.height / 2,
});

let viewport: HTMLDivElement;
let surface: HTMLDivElement;
let sidePanel: HTMLDivElement;

function renderImport(options: { isDisabled?: boolean } = {}) {
  return renderHook(() =>
    useArtworkFileImport({
      viewportRef: { current: viewport },
      boardLayoutItems: boards(),
      resolveInsertTargetBoard: () => boards()[1] ?? null,
      viewportSize: VIEWPORT_SIZE,
      isDisabled: options.isDisabled ?? false,
    }),
  );
}

type DragInit = {
  files?: File[];
  types?: string[];
  x?: number;
  y?: number;
  target?: EventTarget;
  relatedTarget?: EventTarget | null;
};

function drag(type: string, init: DragInit = {}) {
  const files = init.files ?? [png()];
  const dataTransfer = { types: init.types ?? ['Files'], files, dropEffect: 'none' };
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperties(event, {
    clientX: { value: init.x ?? 250 },
    clientY: { value: init.y ?? 250 },
    dataTransfer: { value: dataTransfer },
    relatedTarget: { value: init.relatedTarget ?? null },
  });
  act(() => {
    (init.target ?? surface).dispatchEvent(event);
  });
  return { event, dataTransfer };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  mocks.validateUploadFile.mockResolvedValue(null);
  mocks.uploadTestImage.mockResolvedValue({
    src: IMAGE_URL,
    naturalWidth: 200,
    naturalHeight: 100,
  });
  mocks.uploadVector.mockResolvedValue({ url: VECTOR_URL, id: 31, isMonochrome: false });
  mocks.deleteVector.mockResolvedValue(undefined);
  URL.createObjectURL = vi.fn(() => 'blob:preview');
  URL.revokeObjectURL = vi.fn();

  viewport = document.createElement('div');
  surface = document.createElement('div');
  for (const name of Object.keys(CANVAS_SURFACE_PROPS)) surface.setAttribute(name, '');
  sidePanel = document.createElement('div');
  viewport.appendChild(surface);
  document.body.append(viewport, sidePanel);

  store().hydrate({
    layoutItems: [layout('layout-1', 0), layout('layout-2', 600)],
    activeLayoutId: '',
    selectedLayoutIds: [],
  });
  store().setCamera({ x: 0, y: 0, zoom: 1 });
  store().setHoveredLayerId(null);
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('useArtworkFileImport — drop', () => {
  it('adds an image placeholder showing the file at the centre of the layout', async () => {
    const { unmount } = renderImport();
    const { event } = drag('drop', { files: [png()], x: 40, y: 60 });
    expect(event.defaultPrevented).toBe(true);

    await waitFor(() => expect(layersOf('layout-1')[0]?.src).toBe(IMAGE_URL));
    const [layer] = layersOf('layout-1');
    expect(layersOf('layout-1')).toHaveLength(1);
    expect(isArtworkImageLayer(layer)).toBe(true);
    expect(layer.config).toMatchObject({
      placeholder: true,
      name: 'Image placeholder',
      testedWithImage: true,
      placeholderSrc: PLACEHOLDER_CANVAS_SRC,
    });
    expect(centreOf(layer).x).toBeCloseTo(250, 0);
    expect(centreOf(layer).y).toBeCloseTo(250, 0);
    expect(layersOf('layout-2')).toHaveLength(0);
    unmount();
  });

  it('adds a vector placeholder for an SVG', async () => {
    const { unmount } = renderImport();
    drag('drop', { files: [svg()] });

    await waitFor(() => expect(layersOf('layout-1')[0]?.src).toBe(VECTOR_URL));
    const [layer] = layersOf('layout-1');
    expect(isArtworkVectorLayer(layer)).toBe(true);
    expect(layer.config).toMatchObject({ placeholder: true, testedWithImage: true });
    expect(layer.artworkAssetId).toBe(31);
    expect(mocks.uploadTestImage).not.toHaveBeenCalled();
    unmount();
  });

  it('gives a dropped layer the size of the Add placeholder button, not the file size', async () => {
    const { unmount } = renderImport();
    drag('drop', { files: [png()] });
    await waitFor(() => expect(layersOf('layout-1')[0]?.src).toBe(IMAGE_URL));
    const dropped = layersOf('layout-1')[0];

    const { insertImageLayer } = await import('@/lib/artwork/imageInsertion');
    let addedId: string | null = null;
    await act(async () => {
      addedId = await insertImageLayer({
        board: boards()[1],
        viewport: VIEWPORT_SIZE,
        camera: store().camera,
        src: PLACEHOLDER_CANVAS_SRC,
        kind: 'placeholder',
      });
    });
    const added = layersOf('layout-2').find((layer) => layer.id === addedId);

    expect(dropped.width).toBe(added?.width);
    expect(dropped.height).toBe(added?.height);
    unmount();
  });

  it('targets the layout under the pointer', async () => {
    const { unmount } = renderImport();
    drag('drop', { files: [png()], x: 850, y: 250 });

    await waitFor(() => expect(layersOf('layout-2')).toHaveLength(1));
    expect(layersOf('layout-1')).toHaveLength(0);
    unmount();
  });

  it('creates one layer per valid file and cascades them', async () => {
    const { unmount } = renderImport();
    drag('drop', { files: [png('a.png'), svg(), png('b.png')] });

    await waitFor(() => expect(layersOf('layout-1')).toHaveLength(3));
    const [first, second, third] = layersOf('layout-1');
    expect(isArtworkImageLayer(first)).toBe(true);
    expect(isArtworkVectorLayer(second)).toBe(true);
    expect(isArtworkImageLayer(third)).toBe(true);
    expect(centreOf(first).x).toBeCloseTo(250, 0);
    expect(centreOf(second).x).not.toBeCloseTo(centreOf(first).x, 0);
    expect(centreOf(third).x).not.toBeCloseTo(centreOf(second).x, 0);
    unmount();
  });

  it('toasts each unsupported file and still imports the valid ones', async () => {
    const { unmount } = renderImport();
    drag('drop', { files: [text(), png(), text()] });

    await waitFor(() => expect(layersOf('layout-1')).toHaveLength(1));
    await waitFor(() => expect(toast.danger).toHaveBeenCalledTimes(2));
    expect(toast.danger).toHaveBeenCalledWith(UNSUPPORTED_IMPORT_FILE_MESSAGE);
    unmount();
  });

  it('ignores a drop outside every layout', async () => {
    const { unmount } = renderImport();
    const { event } = drag('drop', { x: 550, y: 250 });
    await act(async () => {});

    expect(event.defaultPrevented).toBe(true);
    expect(mocks.uploadTestImage).not.toHaveBeenCalled();
    expect(layersOf('layout-1')).toHaveLength(0);
    expect(layersOf('layout-2')).toHaveLength(0);
    unmount();
  });

  it('ignores a drop on UI outside the canvas even above a layout', async () => {
    const { unmount } = renderImport();
    drag('drop', { target: sidePanel });
    await act(async () => {});

    expect(mocks.uploadTestImage).not.toHaveBeenCalled();
    expect(layersOf('layout-1')).toHaveLength(0);
    unmount();
  });

  it('leaves drags that carry no files alone', () => {
    const { unmount } = renderImport();
    const over = drag('dragover', { types: ['text/plain'] });
    const drop = drag('drop', { types: ['text/plain'] });

    expect(over.event.defaultPrevented).toBe(false);
    expect(drop.event.defaultPrevented).toBe(false);
    expect(store().hoveredLayerId).toBeNull();
    unmount();
  });

  it('leaves a drop that another drop zone already handled alone', async () => {
    const { unmount } = renderImport();
    surface.addEventListener('drop', (event) => event.preventDefault());
    drag('drop');
    await act(async () => {});

    expect(mocks.uploadTestImage).not.toHaveBeenCalled();
    expect(layersOf('layout-1')).toHaveLength(0);
    unmount();
  });

  it('leaves a drop on a file input to the input', () => {
    const { unmount } = renderImport();
    const input = document.createElement('input');
    input.type = 'file';
    surface.appendChild(input);
    const { event } = drag('drop', { target: input });

    expect(event.defaultPrevented).toBe(false);
    expect(mocks.uploadTestImage).not.toHaveBeenCalled();
    unmount();
  });

  it('does nothing while disabled', async () => {
    const { unmount } = renderImport({ isDisabled: true });
    const over = drag('dragover');
    drag('drop');
    await act(async () => {});

    expect(over.dataTransfer.dropEffect).toBe('none');
    expect(store().hoveredLayerId).toBeNull();
    expect(layersOf('layout-1')).toHaveLength(0);
    unmount();
  });

  it('stops handling drops after unmount', async () => {
    const { unmount } = renderImport();
    unmount();
    const { event } = drag('drop');
    await act(async () => {});

    expect(event.defaultPrevented).toBe(false);
    expect(layersOf('layout-1')).toHaveLength(0);
  });
});

describe('useArtworkFileImport — drag hover', () => {
  it('shows the copy cursor and hovers the layout under the pointer', () => {
    const { unmount } = renderImport();
    const { event, dataTransfer } = drag('dragover', { x: 250 });

    expect(event.defaultPrevented).toBe(true);
    expect(dataTransfer.dropEffect).toBe('copy');
    expect(store().hoveredLayerId).toBe(hoverIdOf('layout-1'));
    unmount();
  });

  it('moves the hover to the next layout instead of sticking to the first', () => {
    const { unmount } = renderImport();
    drag('dragenter', { x: 250 });
    drag('dragover', { x: 850 });
    expect(store().hoveredLayerId).toBe(hoverIdOf('layout-2'));

    drag('dragover', { x: 250 });
    expect(store().hoveredLayerId).toBe(hoverIdOf('layout-1'));
    unmount();
  });

  it('clears the hover between layouts and over UI outside the canvas', () => {
    const { unmount } = renderImport();
    drag('dragover', { x: 250 });
    const gap = drag('dragover', { x: 550 });
    expect(gap.dataTransfer.dropEffect).toBe('none');
    expect(store().hoveredLayerId).toBeNull();

    drag('dragover', { x: 250 });
    drag('dragover', { x: 250, target: sidePanel });
    expect(store().hoveredLayerId).toBeNull();
    unmount();
  });

  it('clears the hover when the drag leaves the window', () => {
    const { unmount } = renderImport();
    drag('dragover', { x: 250 });
    drag('dragleave', { relatedTarget: surface });
    expect(store().hoveredLayerId).toBe(hoverIdOf('layout-1'));

    drag('dragleave', { relatedTarget: null });
    expect(store().hoveredLayerId).toBeNull();
    unmount();
  });

  it('clears the hover on drop', async () => {
    const { unmount } = renderImport();
    drag('dragover', { x: 250 });
    drag('drop', { x: 250 });

    expect(store().hoveredLayerId).toBeNull();
    await waitFor(() => expect(layersOf('layout-1')).toHaveLength(1));
    unmount();
  });
});

describe('useArtworkFileImport — paste', () => {
  it('pastes into the selected layout', async () => {
    useArtworkEditorStore.setState({ activeLayoutId: 'layout-1' });
    const { result, unmount } = renderImport();
    act(() => result.current.pasteFiles([png()]));

    await waitFor(() => expect(layersOf('layout-1')[0]?.src).toBe(IMAGE_URL));
    expect(layersOf('layout-2')).toHaveLength(0);
    unmount();
  });

  it('falls back to the insert target layout when none is selected', async () => {
    const { result, unmount } = renderImport();
    act(() => result.current.pasteFiles([svg()]));

    await waitFor(() => expect(layersOf('layout-2')[0]?.src).toBe(VECTOR_URL));
    expect(layersOf('layout-1')).toHaveLength(0);
    unmount();
  });

  it('toasts an unsupported pasted file', async () => {
    const { result, unmount } = renderImport();
    act(() => result.current.pasteFiles([text()]));

    await waitFor(() => expect(toast.danger).toHaveBeenCalledWith(UNSUPPORTED_IMPORT_FILE_MESSAGE));
    expect(layersOf('layout-2')).toHaveLength(0);
    unmount();
  });

  it('does nothing while disabled', async () => {
    const { result, unmount } = renderImport({ isDisabled: true });
    act(() => result.current.pasteFiles([png()]));
    await act(async () => {});

    expect(mocks.uploadTestImage).not.toHaveBeenCalled();
    expect(layersOf('layout-2')).toHaveLength(0);
    unmount();
  });
});

describe('useArtworkFileImport — failures', () => {
  it('removes the dropped layer and its undo step when the upload fails', async () => {
    mocks.uploadTestImage.mockRejectedValue(new Error('boom'));
    const { unmount } = renderImport();
    drag('drop', { files: [png()] });

    await waitFor(() =>
      expect(toast.danger).toHaveBeenCalledWith('Could not upload the image. Please try again.'),
    );
    await waitFor(() => expect(layersOf('layout-1')).toHaveLength(0));
    expect(store().canUndo).toBe(false);
    expect(store().past).toEqual([]);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    unmount();
  });

  it('removes a pasted vector layer when its upload fails', async () => {
    mocks.uploadVector.mockRejectedValue(new Error('boom'));
    const { result, unmount } = renderImport();
    act(() => result.current.pasteFiles([svg()]));

    await waitFor(() =>
      expect(toast.danger).toHaveBeenCalledWith('Could not upload the vector. Please try again.'),
    );
    await waitFor(() => expect(layersOf('layout-2')).toHaveLength(0));
    expect(store().canUndo).toBe(false);
    unmount();
  });

  it('keeps the files that uploaded when another one in the batch fails', async () => {
    mocks.uploadTestImage
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue({ src: IMAGE_URL, naturalWidth: 200, naturalHeight: 100 });
    const { unmount } = renderImport();
    drag('drop', { files: [png('a.png'), png('b.png')] });

    await waitFor(() => expect(toast.danger).toHaveBeenCalledTimes(1));
    await waitFor(() => {
      expect(layersOf('layout-1')).toHaveLength(1);
      expect(layersOf('layout-1')[0].src).toBe(IMAGE_URL);
    });
    unmount();
  });

  it('adds nothing for a file that fails validation', async () => {
    mocks.validateUploadFile.mockResolvedValue('content');
    const { unmount } = renderImport();
    drag('drop', { files: [png()] });

    await waitFor(() => expect(toast.danger).toHaveBeenCalledTimes(1));
    expect(mocks.uploadTestImage).not.toHaveBeenCalled();
    expect(layersOf('layout-1')).toHaveLength(0);
    expect(store().canUndo).toBe(false);
    unmount();
  });
});
