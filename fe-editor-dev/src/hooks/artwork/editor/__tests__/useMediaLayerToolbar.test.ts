import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useMediaLayerToolbar,
  type UseMediaLayerToolbarOptions,
} from '@/hooks/artwork/editor/useMediaLayerToolbar';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import type { ArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { isLayerUploading } from '@/hooks/artwork/editor/useLayerUploadStatus';
import toast from '@/components/system/Toast/Toast';

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

const LAYOUT_ID = 'layout-1';
const ASSET_ID = 7;
const ASSET_SRC = 'https://cdn.test/asset-7.svg';

function layout(layers: ArtworkLayoutItem['layers']): ArtworkLayoutItem {
  return {
    id: LAYOUT_ID,
    name: LAYOUT_ID,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers,
  };
}

function testedVector(id: string, artworkAssetId = ASSET_ID): ArtworkVectorLayer {
  return {
    ...createDefaultArtworkVectorLayer({
      id,
      x: 10,
      y: 10,
      zCoordinate: 1,
      src: ASSET_SRC,
      artworkAssetId,
      isMonochrome: true,
      config: {
        testedWithVector: true,
        name: 'asset-7.svg',
        keepMe: 'yes',
        fillLibrary: { id: 5, name: 'Palette', collection: 'Warm', color: 'Coral' },
      },
    }),
    colorMode: 'single',
    fill: { hex: '#ff7f50', alpha: 80 },
  };
}

const store = () => useArtworkEditorStore.getState();

function findVector(id: string): ArtworkVectorLayer {
  const layer = store()
    .layoutItems.find((item) => item.id === LAYOUT_ID)
    ?.layers?.find((l) => (l as { id?: string }).id === id);
  if (!layer) throw new Error(`layer ${id} not found`);
  return layer as ArtworkVectorLayer;
}

function seed(layers: ArtworkVectorLayer[], selectedId: string) {
  store().hydrate({
    layoutItems: [layout(layers)],
    activeLayoutId: LAYOUT_ID,
    selectedLayoutIds: [LAYOUT_ID],
  });
  useArtworkEditorStore.setState({ primarySelectedLayerId: selectedId });
}

type PlaceholderOptions = UseMediaLayerToolbarOptions['placeholder'];

function renderToolbar(
  selectedId: string,
  deleteAsset: PlaceholderOptions['deleteAsset'],
  extra: Partial<PlaceholderOptions> = {},
) {
  return renderHook(() =>
    useMediaLayerToolbar({
      selectedLayer: findVector(selectedId),
      activeLayoutId: LAYOUT_ID,
      primarySelectedLayerId: selectedId,
      placeholder: {
        testedFlag: 'testedWithVector',
        clearKeys: ['testedWithVector', 'name', 'fillLibrary'],
        validateFile: () => ({ ok: true }),
        resetFields: { isMonochrome: false, colorMode: 'full', fill: undefined },
        deleteAsset,
        ...extra,
      },
      dynamic: {
        flag: 'library',
        clearKeys: ['library', 'fillLibrary'],
        resetFields: { isMonochrome: false, colorMode: 'full', fill: undefined },
      },
      onDelete: vi.fn(),
      onCopy: vi.fn(),
      onPaste: vi.fn(),
      canPaste: false,
      onDuplicate: vi.fn(),
      reorderLayer: vi.fn(),
    }),
  );
}

describe('useMediaLayerToolbar handleRemoveTest', () => {
  const deleteAsset = vi.fn();

  beforeEach(() => {
    deleteAsset.mockReset().mockResolvedValue(undefined);
  });

  it('deletes the asset and purges it from the store when no other layer uses it', async () => {
    seed(
      [
        testedVector('vec-a'),
        createDefaultArtworkVectorLayer({ id: 'plain', x: 0, y: 0, zCoordinate: 2 }),
      ],
      'vec-a',
    );
    store().updateLayerBounds(LAYOUT_ID, 'vec-a', { xCoordinate: 40 });
    store().commitCanvas();
    expect(JSON.stringify(store().past)).toContain(ASSET_SRC);
    const { result } = renderToolbar('vec-a', deleteAsset);

    expect(result.current.hasTestAsset).toBe(true);
    act(() => {
      result.current.handleRemoveTest();
    });

    expect(deleteAsset).toHaveBeenCalledWith(ASSET_ID);
    expect(findVector('vec-a')).toMatchObject({ isMonochrome: false, colorMode: 'full' });
    expect(findVector('vec-a').fill).toBeUndefined();
    expect(findVector('vec-a').config).toEqual({ keepMe: 'yes' });
    await waitFor(() => {
      const snapshots = [store().baseline, ...store().past, ...store().future];
      expect(JSON.stringify(snapshots)).not.toContain(ASSET_SRC);
    });
    expect(JSON.stringify(store().pageContents)).not.toContain(`"artworkAssetId":${ASSET_ID}`);
  });

  it('keeps the asset when another layer still references it', () => {
    seed([testedVector('vec-a'), testedVector('vec-b')], 'vec-a');
    const { result } = renderToolbar('vec-a', deleteAsset);

    act(() => {
      result.current.handleRemoveTest();
    });

    expect(deleteAsset).not.toHaveBeenCalled();
    expect(findVector('vec-a').artworkAssetId).toBeUndefined();
    expect(findVector('vec-b')).toMatchObject({ artworkAssetId: ASSET_ID, src: ASSET_SRC });
  });

  it('applies the reset fields and clears the configured keys on the selected layer', () => {
    seed([testedVector('vec-a')], 'vec-a');
    const pastBefore = store().past.length;
    const { result } = renderToolbar('vec-a', deleteAsset);

    act(() => {
      result.current.handleRemoveTest();
    });

    const layer = findVector('vec-a');
    expect(layer).toMatchObject({ isMonochrome: false, colorMode: 'full' });
    expect(layer.fill).toBeUndefined();
    expect(layer.src).toBeUndefined();
    expect(layer.artworkAssetId).toBeUndefined();
    expect(layer.config).toEqual({ keepMe: 'yes' });
    expect(store().past).toHaveLength(pastBefore + 1);
  });

  it('does not delete when the layer carries no tested flag', () => {
    const untested = {
      ...testedVector('vec-a'),
      config: { keepMe: 'yes' },
    };
    seed([untested], 'vec-a');
    const { result } = renderToolbar('vec-a', deleteAsset);

    expect(result.current.hasTestAsset).toBe(false);
    act(() => {
      result.current.handleRemoveTest();
    });

    expect(deleteAsset).not.toHaveBeenCalled();
  });
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

const flush = () => new Promise<void>((r) => setTimeout(r, 0));

describe('useMediaLayerToolbar handleUploadFile', () => {
  const deleteAsset = vi.fn();
  const file = new File(['<svg/>'], 'new.svg', { type: 'image/svg+xml' });
  const uploadedAsset = (id: number) => ({
    src: `https://cdn.test/asset-${id}.svg`,
    artworkAssetId: id,
    isMonochrome: true,
  });
  const applySource: NonNullable<PlaceholderOptions['applySource']> = (
    layoutId,
    layer,
    uploaded,
  ) => {
    store().replaceVectorSource(layoutId, layer.id, {
      src: uploaded.src,
      naturalWidth: 10,
      naturalHeight: 10,
      isMonochrome: uploaded.isMonochrome ?? false,
    });
  };

  beforeEach(() => {
    deleteAsset.mockReset().mockResolvedValue(undefined);
  });

  it('deletes the previous asset only after the new one is applied and keeps the colour mode', async () => {
    seed([testedVector('vec-a')], 'vec-a');
    const gate = deferred<void>();
    const assetIdWhenDeleted: (number | undefined)[] = [];
    deleteAsset.mockImplementation(async () => {
      assetIdWhenDeleted.push(findVector('vec-a').artworkAssetId);
    });
    const { result } = renderToolbar('vec-a', deleteAsset, {
      upload: async () => uploadedAsset(8),
      applySource: async (layoutId, layer, uploaded) => {
        await gate.promise;
        applySource(layoutId, layer, uploaded);
      },
    });

    let run!: Promise<void>;
    await act(async () => {
      run = result.current.handleUploadFile(file);
      await flush();
    });
    expect(isLayerUploading('vec-a')).toBe(true);
    expect(deleteAsset).not.toHaveBeenCalled();
    expect(findVector('vec-a')).toMatchObject({ artworkAssetId: ASSET_ID, colorMode: 'single' });

    await act(async () => {
      gate.resolve();
      await run;
    });

    expect(deleteAsset).toHaveBeenCalledWith(ASSET_ID);
    expect(assetIdWhenDeleted).toEqual([8]);
    expect(isLayerUploading('vec-a')).toBe(false);
    expect(findVector('vec-a')).toMatchObject({
      src: 'https://cdn.test/asset-8.svg',
      artworkAssetId: 8,
      isMonochrome: true,
      colorMode: 'single',
      config: { testedWithVector: true, name: 'asset-7.svg', keepMe: 'yes' },
    });
    await waitFor(() => {
      const snapshots = [store().baseline, ...store().past, ...store().future];
      expect(JSON.stringify(snapshots)).not.toContain(ASSET_SRC);
    });
    expect(findVector('vec-a').artworkAssetId).toBe(8);
  });

  it('lets the last picked file win when an earlier upload resolves later', async () => {
    seed([testedVector('vec-a')], 'vec-a');
    const first = deferred<ReturnType<typeof uploadedAsset>>();
    const second = deferred<ReturnType<typeof uploadedAsset>>();
    const upload = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result } = renderToolbar('vec-a', deleteAsset, { upload, applySource });

    let runs!: Promise<void>[];
    await act(async () => {
      runs = [result.current.handleUploadFile(file), result.current.handleUploadFile(file)];
      await flush();
    });
    expect(isLayerUploading('vec-a')).toBe(true);
    await act(async () => {
      second.resolve(uploadedAsset(9));
      await flush();
    });
    expect(findVector('vec-a').artworkAssetId).toBe(9);
    expect(isLayerUploading('vec-a')).toBe(true);
    await act(async () => {
      first.resolve(uploadedAsset(8));
      await Promise.all(runs);
    });

    expect(findVector('vec-a')).toMatchObject({
      src: 'https://cdn.test/asset-9.svg',
      artworkAssetId: 9,
    });
    expect(deleteAsset.mock.calls.map(([id]) => id).sort()).toEqual([ASSET_ID, 8]);
    expect(isLayerUploading('vec-a')).toBe(false);
  });

  it('deletes the uploaded asset when the layer is gone before it is applied', async () => {
    seed([testedVector('vec-a')], 'vec-a');
    const pendingUpload = deferred<ReturnType<typeof uploadedAsset>>();
    const { result } = renderToolbar('vec-a', deleteAsset, {
      upload: () => pendingUpload.promise,
      applySource,
    });

    let run!: Promise<void>;
    await act(async () => {
      run = result.current.handleUploadFile(file);
      await flush();
    });
    store().hydrate({
      layoutItems: [layout([])],
      activeLayoutId: LAYOUT_ID,
      selectedLayoutIds: [LAYOUT_ID],
    });
    await act(async () => {
      pendingUpload.resolve(uploadedAsset(8));
      await run;
    });

    expect(deleteAsset).toHaveBeenCalledTimes(1);
    expect(deleteAsset).toHaveBeenCalledWith(8);
    expect(isLayerUploading('vec-a')).toBe(false);
  });
});

describe('useMediaLayerToolbar handleUploadFile when the upload fails', () => {
  const file = new File(['<svg/>'], 'new.svg', { type: 'image/svg+xml' });

  it('toasts the failure and keeps the layer and its current asset', async () => {
    seed([testedVector('vec-a')], 'vec-a');
    const deleteAsset = vi.fn().mockResolvedValue(undefined);
    const applySource = vi.fn();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.mocked(toast.danger).mockClear();
    vi.mocked(toast.warn).mockClear();
    const { result } = renderToolbar('vec-a', deleteAsset, {
      upload: () => Promise.reject(new Error('boom')),
      uploadFailedMessage: 'Could not upload the vector. Please try again.',
      applySource,
    });

    await act(async () => {
      await result.current.handleUploadFile(file);
    });

    expect(toast.danger).toHaveBeenCalledWith('Could not upload the vector. Please try again.');
    expect(toast.warn).not.toHaveBeenCalled();
    expect(applySource).not.toHaveBeenCalled();
    expect(deleteAsset).not.toHaveBeenCalled();
    const layer = findVector('vec-a');
    expect(layer.src).toBe(ASSET_SRC);
    expect(layer.artworkAssetId).toBe(ASSET_ID);
    expect(isLayerUploading('vec-a')).toBe(false);
    vi.mocked(console.warn).mockRestore();
  });
});

describe('useMediaLayerToolbar handleRemoveDynamic', () => {
  it('clears the source, the persisted config.src and the colour fields together', async () => {
    seed(
      [
        {
          ...createDefaultArtworkVectorLayer({
            id: 'vec-lib',
            x: 0,
            y: 0,
            zCoordinate: 1,
            src: ASSET_SRC,
            isMonochrome: true,
            config: {
              dynamic: true,
              name: 'Star',
              src: ASSET_SRC,
              library: { id: 3, name: 'Shapes', collectionId: 7, collection: 'Basics' },
              fillLibrary: { id: 5, name: 'Palette', collection: 'Warm', color: 'Coral' },
            },
          }),
          colorMode: 'single',
          fill: { hex: '#ff7f50', alpha: 80 },
        },
      ],
      'vec-lib',
    );
    const { result } = renderToolbar('vec-lib', vi.fn());

    expect(result.current.hasDynamicAsset).toBe(true);
    await act(async () => {
      await result.current.handleRemoveDynamic();
    });

    const layer = findVector('vec-lib');
    expect(layer.src).toBeUndefined();
    expect(layer.config).toEqual({ dynamic: true, name: 'Star' });
    expect(layer).toMatchObject({ isMonochrome: false, colorMode: 'full' });
    expect(layer.fill).toBeUndefined();
  });
});
