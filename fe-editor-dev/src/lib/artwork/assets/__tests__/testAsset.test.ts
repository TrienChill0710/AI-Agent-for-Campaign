import { beforeEach, describe, expect, it, vi } from 'vitest';
import toast from '@/components/system/Toast/Toast';
import { isLayerUploading } from '@/hooks/artwork/editor/useLayerUploadStatus';
import {
  prepareTestAssetFile,
  uploadTestAssetToLayer,
  type MediaToolbarPlaceholderConfig,
} from '@/lib/artwork/assets/testAsset';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const validateUploadFile = vi.hoisted(() => vi.fn());

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));
vi.mock('@/utils/uploadValidation.util', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/uploadValidation.util')>()),
  validateUploadFile,
}));

const LAYOUT_ID = 'layout-1';
const PLACEHOLDER_SRC = '/placeholder.png';
const UPLOADED_SRC = 'https://cdn.test/photo.png';
const OBJECT_URL = 'blob:prepared';

const layout: ArtworkLayoutItem = {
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
  layers: [],
};

const store = () => useArtworkEditorStore.getState();
const file = new File(['png'], 'photo.png', { type: 'image/png' });
const blobUrls = { createObjectUrl: vi.fn(() => OBJECT_URL), revokeObjectUrl: vi.fn() };

function config(extra: Partial<MediaToolbarPlaceholderConfig> = {}): MediaToolbarPlaceholderConfig {
  return {
    testedFlag: 'testedWithImage',
    originalSrcKey: 'placeholderSrc',
    clearKeys: ['testedWithImage', 'placeholderSrc'],
    validateFile: () => ({ ok: true }),
    upload: async () => ({ src: UPLOADED_SRC, naturalWidth: 40, naturalHeight: 20 }),
    uploadFailedMessage: 'Could not upload the image. Please try again.',
    ...extra,
  };
}

function addPlaceholder(): string {
  const id = store().addImageLayer(LAYOUT_ID, 10, 10, PLACEHOLDER_SRC, { placeholder: true });
  if (!id) throw new Error('layer was not added');
  store().commitCanvas();
  return id;
}

const findLayer = (id: string) =>
  store().layoutItems[0]?.layers?.find((layer) => (layer as { id?: string }).id === id) as
    | ArtworkImageLayer
    | undefined;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.clearAllMocks();
  validateUploadFile.mockResolvedValue(null);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  store().hydrate({ layoutItems: [layout], activeLayoutId: LAYOUT_ID, selectedLayoutIds: [] });
});

describe('uploadTestAssetToLayer', () => {
  it('applies the uploaded source and marks the layer as tested', async () => {
    const layerId = addPlaceholder();

    const outcome = await uploadTestAssetToLayer(
      config(),
      { layoutId: LAYOUT_ID, layerId },
      { file, objectUrl: OBJECT_URL },
      blobUrls,
    );

    expect(outcome).toBe('applied');
    const layer = findLayer(layerId);
    expect(layer?.src).toBe(UPLOADED_SRC);
    expect(layer?.config).toMatchObject({ testedWithImage: true, placeholderSrc: PLACEHOLDER_SRC });
    expect(blobUrls.revokeObjectUrl).toHaveBeenCalledWith(OBJECT_URL);
    expect(isLayerUploading(layerId)).toBe(false);
  });

  it('reports the uploading state while the upload is in flight', async () => {
    const layerId = addPlaceholder();
    const pending = deferred<{ src: string }>();

    const run = uploadTestAssetToLayer(
      config({ upload: () => pending.promise }),
      { layoutId: LAYOUT_ID, layerId },
      { file },
      blobUrls,
    );
    expect(isLayerUploading(layerId)).toBe(true);
    pending.resolve({ src: UPLOADED_SRC });
    await run;

    expect(isLayerUploading(layerId)).toBe(false);
  });

  it('toasts and leaves the layer untouched when the upload fails', async () => {
    const layerId = addPlaceholder();
    const pastBefore = store().past.length;

    const outcome = await uploadTestAssetToLayer(
      config({ upload: () => Promise.reject(new Error('boom')) }),
      { layoutId: LAYOUT_ID, layerId },
      { file, objectUrl: OBJECT_URL },
      blobUrls,
    );

    expect(outcome).toBe('failed');
    expect(toast.danger).toHaveBeenCalledWith('Could not upload the image. Please try again.');
    expect(toast.warn).not.toHaveBeenCalled();
    const layer = findLayer(layerId);
    expect(layer?.src).toBe(PLACEHOLDER_SRC);
    expect(layer?.config?.testedWithImage).toBeUndefined();
    expect(blobUrls.createObjectUrl).not.toHaveBeenCalled();
    expect(blobUrls.revokeObjectUrl).toHaveBeenCalledWith(OBJECT_URL);
    expect(store().past).toHaveLength(pastBefore);
    expect(isLayerUploading(layerId)).toBe(false);
  });

  it('falls back to a generic message when the config has none', async () => {
    const layerId = addPlaceholder();

    await uploadTestAssetToLayer(
      config({ upload: () => Promise.reject(new Error('boom')), uploadFailedMessage: undefined }),
      { layoutId: LAYOUT_ID, layerId },
      { file },
      blobUrls,
    );

    expect(toast.danger).toHaveBeenCalledWith('Upload failed. Please try again.');
  });

  it('reports a failed upload as skipped once a newer upload took over the layer', async () => {
    const layerId = addPlaceholder();
    const first = deferred<{ src: string }>();
    const second = deferred<{ src: string }>();
    const target = { layoutId: LAYOUT_ID, layerId };

    const firstRun = uploadTestAssetToLayer(
      config({ upload: () => first.promise }),
      target,
      { file },
      blobUrls,
    );
    const secondRun = uploadTestAssetToLayer(
      config({ upload: () => second.promise }),
      target,
      { file },
      blobUrls,
    );
    first.reject(new Error('boom'));
    expect(await firstRun).toBe('skipped');
    second.resolve({ src: UPLOADED_SRC });
    expect(await secondRun).toBe('applied');

    expect(findLayer(layerId)?.src).toBe(UPLOADED_SRC);
  });

  it('skips a config that cannot upload', async () => {
    const layerId = addPlaceholder();

    const outcome = await uploadTestAssetToLayer(
      config({ upload: undefined }),
      { layoutId: LAYOUT_ID, layerId },
      { file, objectUrl: OBJECT_URL },
      blobUrls,
    );

    expect(outcome).toBe('skipped');
    expect(findLayer(layerId)?.src).toBe(PLACEHOLDER_SRC);
    expect(blobUrls.revokeObjectUrl).toHaveBeenCalledWith(OBJECT_URL);
    expect(isLayerUploading(layerId)).toBe(false);
  });
});

describe('prepareTestAssetFile', () => {
  it('toasts the validation message and returns nothing for an invalid file', async () => {
    const prepared = await prepareTestAssetFile(
      config({ validateFile: () => ({ ok: false, message: 'Too large' }) }),
      file,
      blobUrls,
    );

    expect(prepared).toBeNull();
    expect(toast.danger).toHaveBeenCalledWith('Too large');
  });

  it('hands the prepared file on to the later steps', async () => {
    const normalised = new File(['upright'], 'photo.png', { type: 'image/png' });

    const prepared = await prepareTestAssetFile(
      config({ prepareFile: async () => normalised }),
      file,
      blobUrls,
    );

    expect(prepared).toEqual({ file: normalised, objectUrl: undefined });
    expect(blobUrls.createObjectUrl).not.toHaveBeenCalled();
  });

  it('revokes the preview and toasts when the extra validation fails', async () => {
    const prepared = await prepareTestAssetFile(
      config({ extraValidate: async () => ({ ok: false, message: 'Not a valid SVG' }) }),
      file,
      blobUrls,
    );

    expect(prepared).toBeNull();
    expect(blobUrls.revokeObjectUrl).toHaveBeenCalledWith(OBJECT_URL);
    expect(toast.danger).toHaveBeenCalledWith('Not a valid SVG');
  });

  it('keeps the preview url of a file that passes the extra validation', async () => {
    const prepared = await prepareTestAssetFile(
      config({ extraValidate: async () => ({ ok: true }) }),
      file,
      blobUrls,
    );

    expect(prepared).toEqual({ file, objectUrl: OBJECT_URL });
  });

  it('rejects a file that fails the upload-kind check', async () => {
    validateUploadFile.mockResolvedValue('content');

    const prepared = await prepareTestAssetFile(
      config({ uploadKind: 'image', extraValidate: async () => ({ ok: true }) }),
      file,
      blobUrls,
    );

    expect(prepared).toBeNull();
    expect(validateUploadFile).toHaveBeenCalledWith('image', file);
    expect(blobUrls.revokeObjectUrl).toHaveBeenCalledWith(OBJECT_URL);
    expect(toast.danger).toHaveBeenCalledTimes(1);
  });
});
