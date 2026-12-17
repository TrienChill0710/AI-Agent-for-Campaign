import { beforeEach, describe, expect, it, vi } from 'vitest';

const presign = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/sdk.gen', () => ({ Upload: { presignUpload: presign } }));

import { signedFile } from '@/test-utils/uploadFiles';
import { UploadValidationError } from '@/utils/uploadValidation.util';
import {
  contentTypeOf,
  presignUploads,
  putToStorage,
  StorageUploadError,
  uploadFile,
  uploadFiles,
} from '@/lib/services/upload.service';

const png = signedFile('a.png');
const font = signedFile('b.TTF', { type: '' });

const presigned = (fileName: string, index: number) => ({
  fileName,
  mediaId: index + 1,
  fileUrl: `https://cdn/media/1/image/${index}.png`,
  key: `media/1/image/${index}.png`,
  uploadUrl: `https://bucket/${index}`,
  method: 'PUT' as const,
  headers: { 'Content-Type': 'image/png', 'x-amz-tagging': 'status=pending' },
  expiresIn: 900,
});

const fetchMock = vi.fn();

beforeEach(() => {
  presign.mockReset();
  fetchMock.mockReset().mockResolvedValue({ ok: true, status: 200 });
  vi.stubGlobal('fetch', fetchMock);
});

describe('contentTypeOf', () => {
  it('derives the type from the extension and falls back to octet-stream', () => {
    expect(contentTypeOf(png)).toBe('image/png');
    expect(contentTypeOf(font)).toBe('font/ttf');
    expect(contentTypeOf(new File([''], 'x.bin', { type: '' }))).toBe('application/octet-stream');
  });
});

describe('presignUploads', () => {
  it('sends kind, variant and one entry per file, throwing on API errors', async () => {
    presign.mockResolvedValue({ data: { data: [presigned('a.png', 0)] } });
    const { signal } = new AbortController();

    await presignUploads('image', [png], { variant: 'original', signal });

    expect(presign).toHaveBeenCalledWith({
      body: {
        kind: 'image',
        variant: 'original',
        files: [{ fileName: 'a.png', contentType: 'image/png', fileSize: 8 }],
      },
      signal,
      throwOnError: true,
    });
  });

  it('omits variant when not given', async () => {
    presign.mockResolvedValue({ data: { data: [] } });

    await presignUploads('font', [font]);

    expect(presign.mock.calls[0][0].body).not.toHaveProperty('variant');
  });
});

describe('putToStorage', () => {
  it('PUTs the file body with exactly the returned headers', async () => {
    const item = presigned('a.png', 0);

    await putToStorage(item, png);

    expect(fetchMock).toHaveBeenCalledWith('https://bucket/0', {
      method: 'PUT',
      headers: { 'Content-Type': 'image/png', 'x-amz-tagging': 'status=pending' },
      body: png,
      signal: undefined,
    });
  });

  it('throws when storage refuses the body', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 403 });

    await expect(putToStorage(presigned('a.png', 0), png)).rejects.toBeInstanceOf(
      StorageUploadError,
    );
  });
});

describe('uploadFiles', () => {
  it('returns media in file order after every body went up', async () => {
    presign.mockResolvedValue({ data: { data: [presigned('a.png', 0), presigned('c.png', 1)] } });
    const second = signedFile('c.png');

    const result = await uploadFiles('image', [png, second]);

    expect(result).toEqual([
      {
        mediaId: 1,
        key: 'media/1/image/0.png',
        fileUrl: 'https://cdn/media/1/image/0.png',
        fileName: 'a.png',
      },
      {
        mediaId: 2,
        key: 'media/1/image/1.png',
        fileUrl: 'https://cdn/media/1/image/1.png',
        fileName: 'c.png',
      },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('presigns one file at a time for kinds that allow a single file', async () => {
    presign.mockImplementation(async ({ body }) => ({
      data: {
        data: body.files.map((f: { fileName: string }, i: number) => presigned(f.fileName, i)),
      },
    }));
    const psd = signedFile('a.psd');

    await uploadFiles('psd', [psd, psd]);

    expect(presign).toHaveBeenCalledTimes(2);
  });

  it('uploadFile hands back the single result', async () => {
    presign.mockResolvedValue({ data: { data: [presigned('a.png', 0)] } });

    await expect(uploadFile('image', png)).resolves.toMatchObject({ mediaId: 1 });
  });

  it('refuses a file outside the kind rule before presigning', async () => {
    const renamed = new File(['not a png'], 'fake.png', { type: 'image/png' });

    await expect(uploadFiles('image', [png, renamed])).rejects.toBeInstanceOf(
      UploadValidationError,
    );
    await expect(uploadFiles('vector', [png])).rejects.toMatchObject({
      reason: 'format',
      fileName: 'a.png',
    });
    expect(presign).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
