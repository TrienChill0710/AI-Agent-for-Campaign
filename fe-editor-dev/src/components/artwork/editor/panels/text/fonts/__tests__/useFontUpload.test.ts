import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { signedFile } from '@/test-utils/uploadFiles';
import type { UserFont } from '@/lib/artwork/textEngine/fonts/providers/fontBackend';
import { useFontUpload } from '../useFontUpload';

const mockRouteId = vi.hoisted(() => ({ current: '42' as string | undefined }));
const uploadFonts = vi.hoisted(() => vi.fn());
const registerUploadedFonts = vi.hoisted(() => vi.fn());
const toastDanger = vi.hoisted(() => vi.fn());
const toastWarn = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: mockRouteId.current }),
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: toastDanger, warn: toastWarn },
}));

vi.mock('@/lib/artwork/textEngine/fonts/fontLoader', () => ({
  ensureCssFontFace: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/lib/artwork/textEngine/fonts/providers/fontBackend', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/lib/artwork/textEngine/fonts/providers/fontBackend')>();
  return {
    ...actual,
    fontBackend: { uploadFonts, listUserFonts: vi.fn() },
    registerUploadedFonts,
  };
});

function makeFont(family: string): UserFont {
  return { family, category: 'other', weights: [400], isVariable: false };
}

function makeFile(name: string, size = 1024): File {
  const file = signedFile(name, { type: '' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

function changeEvent(files: File[]): React.ChangeEvent<HTMLInputElement> {
  return { target: { files, value: 'picked' } } as unknown as React.ChangeEvent<HTMLInputElement>;
}

describe('useFontUpload', () => {
  beforeEach(() => {
    mockRouteId.current = '42';
    uploadFonts.mockReset();
    registerUploadedFonts.mockReset().mockReturnValue(true);
    toastDanger.mockReset();
    toastWarn.mockReset();
  });

  it('uploads every valid file and reports fonts in selection order', async () => {
    const fonts = [makeFont('Alpha'), makeFont('Beta')];
    uploadFonts.mockResolvedValue({
      uploaded: fonts.map((font) => ({ font, duplicate: false })),
      failed: [],
    });
    const onUploaded = vi.fn();
    const { result } = renderHook(() => useFontUpload(onUploaded));
    const files = [makeFile('alpha.ttf'), makeFile('beta.OTF')];

    await act(() => result.current.handleFileChange(changeEvent(files)));

    expect(uploadFonts).toHaveBeenCalledWith(42, files);
    expect(onUploaded).toHaveBeenCalledWith(fonts);
    expect(registerUploadedFonts).toHaveBeenCalledWith(42, fonts);
    expect(toastDanger).not.toHaveBeenCalled();
    expect(toastWarn).not.toHaveBeenCalled();
  });

  it('skips invalid files with a toast and still uploads the valid ones', async () => {
    uploadFonts.mockResolvedValue({
      uploaded: [{ font: makeFont('Alpha'), duplicate: false }],
      failed: [],
    });
    const onUploaded = vi.fn();
    const { result } = renderHook(() => useFontUpload(onUploaded));
    const valid = makeFile('alpha.ttf');

    await act(() =>
      result.current.handleFileChange(
        changeEvent([makeFile('notes.woff2'), makeFile('huge.ttf', 10 * 1024 * 1024 + 1), valid]),
      ),
    );

    expect(toastDanger).toHaveBeenCalledTimes(2);
    expect(toastDanger).toHaveBeenCalledWith(
      'Unsupported file format. Please select an .otf or .ttf file.',
      'notes.woff2',
    );
    expect(toastDanger).toHaveBeenCalledWith(
      'File size is too large. Please select a file under 10MB.',
      'huge.ttf',
    );
    expect(uploadFonts).toHaveBeenCalledWith(42, [valid]);
    expect(onUploaded).toHaveBeenCalledTimes(1);
  });

  it('selects the existing font and warns when the upload is a duplicate', async () => {
    const existing = makeFont('Alpha');
    uploadFonts.mockResolvedValue({ uploaded: [{ font: existing, duplicate: true }], failed: [] });
    const onUploaded = vi.fn();
    const { result } = renderHook(() => useFontUpload(onUploaded));

    await act(() => result.current.handleFileChange(changeEvent([makeFile('alpha.ttf')])));

    expect(toastWarn).toHaveBeenCalledWith('This font already exists.', undefined);
    expect(onUploaded).toHaveBeenCalledWith([existing]);
  });

  it('names the duplicated files when several fonts are uploaded together', async () => {
    uploadFonts.mockResolvedValue({
      uploaded: [
        { font: makeFont('Alpha'), duplicate: true, fileName: 'alpha.ttf' },
        { font: makeFont('Beta'), duplicate: false, fileName: 'beta.ttf' },
      ],
      failed: [],
    });
    const { result } = renderHook(() => useFontUpload(vi.fn()));

    await act(() =>
      result.current.handleFileChange(changeEvent([makeFile('alpha.ttf'), makeFile('beta.ttf')])),
    );

    expect(toastWarn).toHaveBeenCalledWith('This font already exists.', 'alpha.ttf');
  });

  it('groups files rejected for the same reason into one toast', async () => {
    const { result } = renderHook(() => useFontUpload(vi.fn()));

    await act(() =>
      result.current.handleFileChange(changeEvent([makeFile('a.woff'), makeFile('b.woff2')])),
    );

    expect(toastDanger).toHaveBeenCalledTimes(1);
    expect(toastDanger).toHaveBeenCalledWith(
      'Unsupported file format. Please select an .otf or .ttf file.',
      'a.woff, b.woff2',
    );
  });

  it('does not apply the fonts when another artwork opened during the upload', async () => {
    uploadFonts.mockResolvedValue({
      uploaded: [{ font: makeFont('Alpha'), duplicate: false }],
      failed: [],
    });
    registerUploadedFonts.mockReturnValue(false);
    const onUploaded = vi.fn();
    const { result } = renderHook(() => useFontUpload(onUploaded));

    await act(() => result.current.handleFileChange(changeEvent([makeFile('alpha.ttf')])));

    expect(onUploaded).not.toHaveBeenCalled();
    expect(result.current.isUploading).toBe(false);
  });

  it('does not apply the fonts after the picker unmounts', async () => {
    let resolveUpload: (value: unknown) => void = () => {};
    uploadFonts.mockReturnValue(new Promise((resolve) => (resolveUpload = resolve)));
    const onUploaded = vi.fn();
    const { result, unmount } = renderHook(() => useFontUpload(onUploaded));

    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = result.current.handleFileChange(changeEvent([makeFile('alpha.ttf')]));
    });
    unmount();
    resolveUpload({ uploaded: [{ font: makeFont('Alpha'), duplicate: false }], failed: [] });
    await act(() => pending);

    expect(registerUploadedFonts).toHaveBeenCalledTimes(1);
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it('reports to the latest callback and ignores a second upload while one is running', async () => {
    let resolveUpload: (value: unknown) => void = () => {};
    uploadFonts.mockReturnValue(new Promise((resolve) => (resolveUpload = resolve)));
    const first = vi.fn();
    const latest = vi.fn();
    const { result, rerender } = renderHook(({ handler }) => useFontUpload(handler), {
      initialProps: { handler: first },
    });

    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = result.current.handleFileChange(changeEvent([makeFile('alpha.ttf')]));
    });
    rerender({ handler: latest });
    await act(() => result.current.handleFileChange(changeEvent([makeFile('beta.ttf')])));
    resolveUpload({ uploaded: [{ font: makeFont('Alpha'), duplicate: false }], failed: [] });
    await act(() => pending);

    expect(uploadFonts).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
  });

  it('applies to the selection captured when the files were picked, even after unmount', async () => {
    let resolveUpload: (value: unknown) => void = () => {};
    uploadFonts.mockReturnValue(new Promise((resolve) => (resolveUpload = resolve)));
    const atPick = vi.fn();
    const afterSelectionChange = vi.fn();
    const { result, rerender, unmount } = renderHook(
      ({ handler }) => useFontUpload(handler, { applyToSelectionAtPick: true }),
      { initialProps: { handler: atPick } },
    );

    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = result.current.handleFileChange(changeEvent([makeFile('alpha.ttf')]));
    });
    rerender({ handler: afterSelectionChange });
    unmount();
    resolveUpload({ uploaded: [{ font: makeFont('Alpha'), duplicate: false }], failed: [] });
    await act(() => pending);

    expect(atPick).toHaveBeenCalledTimes(1);
    expect(afterSelectionChange).not.toHaveBeenCalled();
  });

  it('does not call the API when every file is invalid', async () => {
    const onUploaded = vi.fn();
    const { result } = renderHook(() => useFontUpload(onUploaded));

    await act(() => result.current.handleFileChange(changeEvent([makeFile('font.woff')])));

    expect(uploadFonts).not.toHaveBeenCalled();
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it('keeps the fonts that uploaded when another batch fails', async () => {
    const alpha = makeFont('Alpha');
    uploadFonts.mockResolvedValue({
      uploaded: [{ font: alpha, duplicate: false }],
      failed: [makeFile('broken.ttf')],
    });
    const onUploaded = vi.fn();
    const { result } = renderHook(() => useFontUpload(onUploaded));

    await act(() =>
      result.current.handleFileChange(changeEvent([makeFile('alpha.ttf'), makeFile('broken.ttf')])),
    );

    expect(toastDanger).toHaveBeenCalledWith('Failed to upload font. Try again.', 'broken.ttf');
    expect(onUploaded).toHaveBeenCalledWith([alpha]);
  });

  it('shows a toast when the upload request fails', async () => {
    uploadFonts.mockRejectedValue(new Error('boom'));
    const onUploaded = vi.fn();
    const { result } = renderHook(() => useFontUpload(onUploaded));

    await act(() => result.current.handleFileChange(changeEvent([makeFile('alpha.ttf')])));

    expect(toastDanger).toHaveBeenCalledWith('Failed to upload font. Try again.');
    expect(onUploaded).not.toHaveBeenCalled();
    expect(result.current.isUploading).toBe(false);
  });

  it('asks to save the artwork first when the route has no artwork id', () => {
    mockRouteId.current = undefined;
    const { result } = renderHook(() => useFontUpload(vi.fn()));

    act(() => result.current.openFilePicker());

    expect(toastDanger).toHaveBeenCalledWith('Save the artwork before uploading a font.');
  });
});
