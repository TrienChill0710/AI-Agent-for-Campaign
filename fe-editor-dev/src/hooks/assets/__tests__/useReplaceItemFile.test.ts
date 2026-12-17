import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useReplaceItemFile } from '@/hooks/assets/useReplaceItemFile';
import { signedFile } from '@/test-utils/uploadFiles';

const toast = vi.hoisted(() => ({ danger: vi.fn(), success: vi.fn(), warn: vi.fn() }));
vi.mock('@/components/system/Toast/Toast', () => ({ default: toast }));

const api = vi.hoisted(() => {
  const media = (mediaId: number, file: File) => ({
    mediaId,
    key: `media/1/${mediaId}`,
    fileUrl: `https://cdn/${mediaId}`,
    fileName: file.name,
  });
  return {
    uploadFile: vi.fn(async (_kind: string, file: File, options?: { variant?: string }) =>
      media(options?.variant === 'thumbnail' ? 901 : 900, file),
    ),
    updateClipart: vi.fn(),
    updateFont: vi.fn(),
    updatePattern: vi.fn(),
  };
});

vi.mock('@/lib/services/upload.service', () => ({ uploadFile: api.uploadFile }));
vi.mock('@/lib/services/clipart.service', () => ({ updateClipart: api.updateClipart }));
vi.mock('@/lib/services/font.service', () => ({ updateFont: api.updateFont }));
vi.mock('@/lib/services/pattern.service', () => ({ updatePattern: api.updatePattern }));

const renderReplace = (type: 'clipart' | 'font' | 'pattern') => {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return renderHook(() => useReplaceItemFile(type, 7), {
    wrapper: ({ children }) =>
      React.createElement(QueryClientProvider, { client: queryClient }, children),
  });
};

const png = signedFile('new.png');
const ttf = signedFile('new.ttf');

beforeEach(() => {
  vi.clearAllMocks();
  // jsdom has no object URLs.
  URL.createObjectURL = vi.fn(() => 'blob:new');
  URL.revokeObjectURL = vi.fn();
});

describe('replacing an item file', () => {
  it('points the item at the new file and its new thumbnail in one update', async () => {
    api.updateClipart.mockResolvedValue({ id: 5, media: { id: 900 } });
    const { result } = renderReplace('clipart');

    let done: boolean | undefined;
    await act(async () => {
      done = await result.current.replace({ collectionId: 3, id: 5, file: png });
    });

    expect(done).toBe(true);
    expect(api.uploadFile).toHaveBeenCalledWith('image', png, { variant: 'original' });
    expect(api.uploadFile).toHaveBeenCalledWith('image', png, { variant: 'thumbnail' });
    expect(api.updateClipart.mock.calls).toEqual([
      [7, 3, 5, { mediaId: 900, thumbnailMediaId: 901 }],
    ]);
    expect(toast.danger).not.toHaveBeenCalled();
  });

  it('clears a font thumbnail, since a font file cannot be one', async () => {
    api.updateFont.mockResolvedValue({ id: 5, media: { id: 900 } });
    const { result } = renderReplace('font');

    await act(async () => {
      await result.current.replace({ collectionId: 3, id: 5, file: ttf });
    });

    expect(api.uploadFile.mock.calls).toEqual([['font', ttf, undefined]]);
    expect(api.updateFont.mock.calls).toEqual([
      [7, 3, 5, { mediaId: 900, thumbnailMediaId: null }],
    ]);
  });

  it('leaves a pattern thumbnail as it is', async () => {
    api.updatePattern.mockResolvedValue({ id: 5, media: { id: 900 } });
    const { result } = renderReplace('pattern');

    await act(async () => {
      await result.current.replace({ collectionId: 3, id: 5, file: png });
    });

    expect(api.uploadFile.mock.calls).toEqual([['pattern', png, undefined]]);
    expect(api.updatePattern.mock.calls).toEqual([[7, 3, 5, { mediaId: 900 }]]);
  });

  it('fails while the API ignores mediaId', async () => {
    api.updateClipart.mockResolvedValue({ id: 5, media: { id: 1 } });
    const { result } = renderReplace('clipart');

    let done: boolean | undefined;
    await act(async () => {
      done = await result.current.replace({ collectionId: 3, id: 5, file: png });
    });

    expect(done).toBe(false);
    expect(api.updateClipart).toHaveBeenCalledTimes(1);
  });

  it('refuses a file of the wrong type before uploading anything', async () => {
    const { result } = renderReplace('font');

    let done: boolean | undefined;
    await act(async () => {
      done = await result.current.replace({ collectionId: 3, id: 5, file: png });
    });

    expect(done).toBe(false);
    expect(api.uploadFile).not.toHaveBeenCalled();
    expect(toast.danger).toHaveBeenCalledWith('Only TTF and OTF files are supported');
  });
});
