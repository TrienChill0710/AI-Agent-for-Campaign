import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultWrapWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapPresets';
import type {
  ArtworkTextWrapWarpPayload,
  WrapUploadedShape,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { OutlineNotDetectedError } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/svgPathToKnots';
import { fitWrapHeightScale } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapMath';

// --- Mocks -------------------------------------------------------------

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

/** Route param `id` served by the mocked `useParams` — lets tests simulate the create route. */
const { mockRouteId } = vi.hoisted(() => ({
  mockRouteId: { current: '123' as string | undefined },
}));
vi.mock('next/navigation', () => ({
  useParams: () => ({ id: mockRouteId.current }),
}));

const uploadShapeMutate = vi.fn();
const deleteShapeMutate = vi.fn();
vi.mock('@tanstack/react-query', () => ({
  useMutation: (opts: { mutationFn?: () => Promise<unknown> }) => ({
    mutateAsync: opts?.mutationFn ?? vi.fn(),
    isPending: false,
  }),
}));

vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  uploadArtworkAssetsMutation: () => ({ mutationFn: uploadShapeMutate }),
  artworkAssetsControllerDeleteMutation: () => ({ mutationFn: deleteShapeMutate }),
}));

const staged = (files: File[]) =>
  files.map((file) => ({ fileName: file.name, key: `media/1/shape/${file.name}` }));
const stageFiles = vi.fn(async (_kind: string, files: File[]) => staged(files));
vi.mock('@/lib/services/upload.service', () => ({
  stageFiles: (kind: string, files: File[]) => stageFiles(kind, files),
}));

const extractOutlineFromFile = vi.fn();
vi.mock('@/lib/artwork/warpText/wrap/outlineExtraction', () => ({
  OutlineNotDetectedError,
  extractOutlineFromFile: (file: File) => extractOutlineFromFile(file),
}));
vi.mock('@makeit-pod/core/artwork/layers/text/warp/engine/wrap/shapeOutline', () => ({
  outlineToThumbnailDataUrl: () => 'data:image/svg+xml;charset=utf-8,mock-thumbnail',
}));

// useArtworkTextPropertyActions reads from the real store; no mock needed.
import { useArtworkShapeUpload } from '@/hooks/artwork/editor/useArtworkShapeUpload';

// --- Helpers ------------------------------------------------------------

function layout(overrides: Partial<ArtworkLayoutItem> & { id: string }): ArtworkLayoutItem {
  return {
    name: overrides.id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    ...overrides,
  } as ArtworkLayoutItem;
}

function seed() {
  useArtworkEditorStore.getState().hydrate({
    layoutItems: [layout({ id: 'layout-1', name: 'L1' })],
    activeLayoutId: 'layout-1',
    selectedLayoutIds: ['layout-1'],
  });
}

function createWrapLayer(): string {
  const id = useArtworkEditorStore.getState().addTextLayer('layout-1', 50, 50, {
    warp: { type: 'wrap', payload: createDefaultWrapWarpPayload() },
  });
  if (!id) throw new Error('failed to create wrap layer');
  return id;
}

function wrapPayload(): ArtworkTextWrapWarpPayload {
  const item = useArtworkEditorStore.getState().layoutItems.find((l) => l.id === 'layout-1');
  const layer = item?.layers?.[0];
  if (!layer || !('warp' in layer)) throw new Error('no wrap layer');
  return (layer as { warp: { payload: ArtworkTextWrapWarpPayload } }).warp.payload;
}

function makeKnots() {
  return Array.from({ length: 6 }, (_, i) => ({
    point: { x: i * 10, y: 0 },
    handleIn: { x: 0, y: 0 },
    handleOut: { x: 0, y: 0 },
  })) as unknown as import('@makeit-pod/core/artwork/layers/text/warp/engine/types').ArtworkTextWrapKnots;
}

const PNG_FILE = new File([new Uint8Array([1])], 'star.png', { type: 'image/png' });

beforeEach(() => {
  vi.clearAllMocks();
  mockRouteId.current = '123';
  seed();
});

describe('useArtworkShapeUpload', () => {
  it('uploads, extracts outline, stores uploadedShape, and commits (AC4)', async () => {
    const _id = createWrapLayer();
    uploadShapeMutate.mockResolvedValue({
      data: [
        {
          asset: {
            id: 7,
            media: { fileName: 'star.png', fileUrl: 'https://cdn/star.png', mimeType: 'image/png' },
          },
          duplicate: false,
        },
      ],
    });
    extractOutlineFromFile.mockResolvedValue({ knots: makeKnots() });

    const { result } = renderHook(() => useArtworkShapeUpload());

    await act(async () => {
      await result.current.uploadShape(PNG_FILE);
    });

    expect(stageFiles).toHaveBeenCalledWith('shape', [PNG_FILE]);
    expect(uploadShapeMutate).toHaveBeenCalledWith({
      body: { files: staged([PNG_FILE]) },
      path: { artworkId: 123 },
      query: { type: 'shape' },
    });
    expect(extractOutlineFromFile).toHaveBeenCalled();
    const payload = wrapPayload();
    expect(payload.uploadedShape).not.toBeNull();
    const uploaded = payload.uploadedShape as WrapUploadedShape;
    expect(uploaded.assetId).toBe('7');
    expect(uploaded.fileUrl).toBe('https://cdn/star.png');
    expect(uploaded.mimeType).toBe('image/png');
    expect(uploaded.thumbnailDataUrl).toBe('data:image/svg+xml;charset=utf-8,mock-thumbnail');
    expect(uploaded.name).toBe('star.png');
    expect(payload.mode).toBe('transform');
    expect(payload.preset).toBe('custom');
  });

  it('refuses upload on the create route (no artworkId yet) with a clear error', async () => {
    const _id = createWrapLayer();
    mockRouteId.current = undefined;

    const { result } = renderHook(() => useArtworkShapeUpload());

    let threw = false;
    await act(async () => {
      try {
        await result.current.uploadShape(PNG_FILE);
      } catch {
        threw = true;
      }
    });
    expect(threw).toBe(true);
    expect(stageFiles).not.toHaveBeenCalled();
    expect(uploadShapeMutate).not.toHaveBeenCalled();
    expect(extractOutlineFromFile).not.toHaveBeenCalled();
    expect(result.current.uploadError).toContain('Save the artwork');
    // Layer untouched.
    const payload = wrapPayload();
    expect(payload.uploadedShape).toBeNull();
  });

  it('rolls back the uploaded asset and toasts on OutlineNotDetectedError (EC-19)', async () => {
    const _id = createWrapLayer();
    uploadShapeMutate.mockResolvedValue({
      data: [
        { asset: { id: 9, media: { fileName: 'blank.png', fileUrl: 'u' } }, duplicate: false },
      ],
    });
    extractOutlineFromFile.mockRejectedValue(
      new OutlineNotDetectedError('No outline could be traced from the PNG image.'),
    );
    deleteShapeMutate.mockResolvedValue({ data: { id: 9, affectedLayerCount: 0 } });

    const { result } = renderHook(() => useArtworkShapeUpload());

    let threw = false;
    await act(async () => {
      try {
        await result.current.uploadShape(PNG_FILE);
      } catch {
        threw = true;
      }
    });
    expect(threw).toBe(true);

    // The rollback DELETE is fire-and-forget; let it settle.
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    // Rollback DELETE called with the just-created asset id.
    expect(deleteShapeMutate).toHaveBeenCalledWith({ path: { artworkId: 123, id: 9 } });
    // Layer left untouched.
    const payload = wrapPayload();
    expect(payload.uploadedShape).toBeNull();
    expect(result.current.uploadError).toContain('could not be detected');
  });

  it('deleteShape clears uploadedShape and DELETEs the backend asset (AC4/EC-20)', async () => {
    const _id = createWrapLayer();
    // Seed an uploaded shape (preset is 'custom' after upload).
    useArtworkEditorStore.getState().updateTextWarp('layout-1', _id, {
      type: 'wrap',
      payload: {
        preset: 'custom',
        curve: 100,
        mode: 'transform',
        uploadedShape: {
          knots: makeKnots(),
          name: 'star.png',
          assetId: '42',
          fileUrl: 'https://cdn/star.png',
        },
      },
    });
    useArtworkEditorStore.getState().commitCanvas();
    deleteShapeMutate.mockResolvedValue({ data: { id: 42, affectedLayerCount: 0 } });

    const { result } = renderHook(() => useArtworkShapeUpload());

    await act(async () => {
      await result.current.deleteShape();
    });

    expect(deleteShapeMutate).toHaveBeenCalledWith({ path: { artworkId: 123, id: 42 } });
    const payload = wrapPayload();
    expect(payload.uploadedShape).toBeNull();
    expect(payload.mode).toBe('normal');
    expect(payload.preset).toBe('bow-tie');

    // heightScale is re-derived (fit) so the Bow Tie mesh keeps filling the box
    // instead of snapping to natural scale (§8B, same as selectPreset/Reset).
    const item = useArtworkEditorStore.getState().layoutItems.find((l) => l.id === 'layout-1');
    const textLayer = item?.layers?.[0] as unknown as {
      width: number;
      height: number;
      font: { size: number };
    };
    const expected = fitWrapHeightScale(
      {
        preset: 'bow-tie',
        curve: 100,
        mode: 'normal',
        customKnots: undefined,
        uploadedShape: null,
      },
      textLayer.width,
      textLayer.height,
      textLayer.font.size,
    );
    expect(payload.heightScale).toBe(expected);
  });

  it('deleteShape is a no-op when there is no uploadedShape', async () => {
    const _id = createWrapLayer();
    deleteShapeMutate.mockClear();

    const { result } = renderHook(() => useArtworkShapeUpload());
    await act(async () => {
      await result.current.deleteShape();
    });
    expect(deleteShapeMutate).not.toHaveBeenCalled();
  });
});
