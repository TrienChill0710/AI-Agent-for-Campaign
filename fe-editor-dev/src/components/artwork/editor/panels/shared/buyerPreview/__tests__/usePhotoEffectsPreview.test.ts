import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePhotoEffectsPreview } from '../usePhotoEffectsPreview';

const processPhoto = vi.hoisted(() => vi.fn());
const toastDanger = vi.hoisted(() => vi.fn());
const toastSuccess = vi.hoisted(() => vi.fn());
const toastWarn = vi.hoisted(() => vi.fn());
const measurePreviewSource = vi.hoisted(() => vi.fn());

vi.mock('@tanstack/react-query', () => ({
  useMutation: (opts: { mutationFn: (variables: unknown) => Promise<unknown> }) => ({
    mutateAsync: opts.mutationFn,
    isPending: false,
  }),
}));
vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  artworkControllerProcessPhotoMutation: () => ({ mutationFn: processPhoto }),
}));
vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: toastDanger, success: toastSuccess, warn: toastWarn },
}));
vi.mock('@/lib/artwork/previewSource', () => ({ measurePreviewSource }));

const file = new File(['img'], 'photo.png', { type: 'image/png' });
const source = { url: 'blob:original', file };
const processedBlob = new Blob(['out'], { type: 'image/png' });

describe('usePhotoEffectsPreview', () => {
  beforeEach(() => {
    processPhoto.mockReset();
    toastDanger.mockReset();
    toastSuccess.mockReset();
    toastWarn.mockReset();
    measurePreviewSource.mockReset().mockResolvedValue({ width: 10, height: 20 });
    URL.createObjectURL = vi.fn(() => 'blob:processed');
    URL.revokeObjectURL = vi.fn();
  });

  it('cannot refresh without a source or without anything to apply', () => {
    expect(
      renderHook(() => usePhotoEffectsPreview(null, 'watercolor', null)).result.current,
    ).toMatchObject({ canRefresh: false, processed: null });
    expect(
      renderHook(() => usePhotoEffectsPreview(source, null, null)).result.current,
    ).toMatchObject({ canRefresh: false });
  });

  it('sends the file, the active effect and the tool, then exposes the processed image', async () => {
    processPhoto.mockResolvedValue(processedBlob);
    const { result } = renderHook(() =>
      usePhotoEffectsPreview(source, 'watercolor', 'remove_background'),
    );
    expect(result.current.canRefresh).toBe(true);

    await act(() => result.current.refresh());

    expect(processPhoto.mock.calls[0][0]).toEqual({
      body: { file, photoEffects: ['watercolor'], photoTool: 'remove_background' },
      signal: expect.any(AbortSignal),
    });
    expect(result.current.processed).toMatchObject({
      url: 'blob:processed',
      size: { width: 10, height: 20 },
    });
    expect(toastSuccess).toHaveBeenCalledTimes(1);
  });

  it('omits the effect and tool fields that are off', async () => {
    processPhoto.mockResolvedValue(processedBlob);
    const { result } = renderHook(() => usePhotoEffectsPreview(source, null, 'face_cut_out'));

    await act(() => result.current.refresh());

    expect(processPhoto.mock.calls[0][0]).toEqual({
      body: { file, photoTool: 'face_cut_out' },
      signal: expect.any(AbortSignal),
    });
  });

  it('falls back to the original image when the effect, tool or source changes', async () => {
    processPhoto.mockResolvedValue(processedBlob);
    const { result, rerender } = renderHook(
      ({ effect, src }: { effect: 'watercolor' | 'pencil_drawing'; src: typeof source }) =>
        usePhotoEffectsPreview(src, effect, null),
      { initialProps: { effect: 'watercolor', src: source } },
    );
    await act(() => result.current.refresh());
    expect(result.current.processed).not.toBeNull();

    rerender({ effect: 'pencil_drawing', src: source });
    expect(result.current.processed).toBeNull();

    rerender({ effect: 'watercolor', src: source });
    expect(result.current.processed).not.toBeNull();

    rerender({ effect: 'watercolor', src: { url: 'blob:other', file } });
    expect(result.current.processed).toBeNull();
  });

  it('aborts the request and warns when the effect changes while it is in flight', async () => {
    processPhoto.mockImplementation(
      ({ signal }: { signal: AbortSignal }) =>
        new Promise<Blob>((_, reject) => {
          const abort = () => reject(new DOMException('Aborted', 'AbortError'));
          if (signal.aborted) abort();
          else signal.addEventListener('abort', abort);
        }),
    );
    const { result, rerender } = renderHook(
      ({ effect }: { effect: 'watercolor' | 'pencil_drawing' }) =>
        usePhotoEffectsPreview(source, effect, null),
      { initialProps: { effect: 'watercolor' } },
    );
    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = result.current.refresh();
    });
    expect(result.current.isProcessing).toBe(true);
    rerender({ effect: 'pencil_drawing' });
    await act(() => pending);

    expect(processPhoto.mock.calls[0][0].signal.aborted).toBe(true);
    expect(toastWarn).toHaveBeenCalledTimes(1);
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastDanger).not.toHaveBeenCalled();
    expect(result.current.processed).toBeNull();
    expect(result.current.isProcessing).toBe(false);
  });

  it('does not warn when the options change while nothing is in flight', () => {
    const { rerender } = renderHook(
      ({ effect }: { effect: 'watercolor' | 'pencil_drawing' }) =>
        usePhotoEffectsPreview(source, effect, null),
      { initialProps: { effect: 'watercolor' } },
    );
    rerender({ effect: 'pencil_drawing' });
    expect(toastWarn).not.toHaveBeenCalled();
  });

  it('fetches the bytes when the source is a stored url', async () => {
    processPhoto.mockResolvedValue(processedBlob);
    const stored = new Blob(['stored'], { type: 'image/jpeg' });
    // Not `new Response(stored)`: Node's Response reads a Blob body through `blob.stream()`,
    // which jsdom's Blob lacks. The hook only reads `ok` and `blob()`.
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => ({
      ok: true,
      status: 200,
      blob: async () => stored,
    }));
    vi.stubGlobal('fetch', fetchMock);
    const { result } = renderHook(() =>
      usePhotoEffectsPreview({ url: 'https://cdn.test/photo.jpg', file: null }, 'watercolor', null),
    );

    await act(() => result.current.refresh());

    expect(fetchMock).toHaveBeenCalledWith('https://cdn.test/photo.jpg', {
      signal: expect.any(AbortSignal),
    });
    const sent = processPhoto.mock.calls[0][0].body.file as File;
    expect(sent).toBeInstanceOf(File);
    expect(sent.name).toBe('photo.jpg');
    expect(sent.type).toBe('image/jpeg');
    expect(result.current.processed).not.toBeNull();
    vi.unstubAllGlobals();
  });

  it('shows the backend message when processing fails and keeps the original image', async () => {
    processPhoto.mockRejectedValue({ statusCode: 413, message: 'File is too large' });
    const { result } = renderHook(() => usePhotoEffectsPreview(source, 'watercolor', null));

    await act(() => result.current.refresh());

    expect(toastDanger).toHaveBeenCalledWith('File is too large');
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(result.current.processed).toBeNull();
  });
});
