import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { normaliseImageFile } from '@/lib/artwork/imageSource';

const readJpegOrientation = vi.hoisted(() => vi.fn());
vi.mock('@makeit-pod/core/shared/exifOrientation', () => ({ readJpegOrientation }));

/** The browser decodes with the EXIF orientation applied: a turned photo comes back upright. */
const decoded = { width: 300, height: 400, close: vi.fn() };

beforeEach(() => {
  readJpegOrientation.mockReset().mockReturnValue(1);
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(decoded));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: vi.fn(),
  } as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
    callback(new Blob(['upright'], { type: 'image/jpeg' }));
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const jpeg = () => new File(['raw'], 'photo.jpg', { type: 'image/jpeg' });

describe('normaliseImageFile', () => {
  it('keeps a file without an orientation as picked, with its size', async () => {
    const file = new File(['png'], 'logo.png', { type: 'image/png' });
    const result = await normaliseImageFile(file);
    expect(result.file).toBe(file);
    expect(result.size).toEqual({ width: 300, height: 400 });
    expect(readJpegOrientation).not.toHaveBeenCalled();
  });

  it('stores a turned JPEG upright, encoded again as JPEG', async () => {
    readJpegOrientation.mockReturnValue(6);
    const file = jpeg();
    const result = await normaliseImageFile(file);
    expect(result.file).not.toBe(file);
    expect(result.file.name).toBe('photo.jpg');
    expect(result.file.type).toBe('image/jpeg');
    expect(await result.file.text()).toBe('upright');
    expect(result.size).toEqual({ width: 300, height: 400 });
  });

  it('falls back to the picked file without a size when it cannot be decoded', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('bad image')));
    const file = jpeg();
    expect(await normaliseImageFile(file)).toEqual({ file, size: null });
  });
});
