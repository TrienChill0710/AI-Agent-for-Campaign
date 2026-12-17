import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadBuyerPhoto } from '../ui/panel/QrcodeBuyerPreviewPanel';

const imageSize = vi.hoisted(() => ({ next: null as { width: number; height: number } | null }));

vi.mock('@/lib/artwork/imageCache', () => ({
  loadImageSize: () => Promise.resolve(imageSize.next),
}));

const file = new File(['x'], 'logo.svg', { type: 'image/svg+xml' });

describe('loadBuyerPhoto', () => {
  // jsdom has no object URLs: stand them in for each test.
  const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:http://localhost/photo');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => {
    URL.createObjectURL = original.create;
    URL.revokeObjectURL = original.revoke;
  });

  it('keeps the photo with its natural size', async () => {
    imageSize.next = { width: 300, height: 200 };
    await expect(loadBuyerPhoto(file)).resolves.toEqual({
      url: 'blob:http://localhost/photo',
      width: 300,
      height: 200,
    });
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  });

  it('refuses a photo without a size (an SVG with only a viewBox) and frees its URL', async () => {
    imageSize.next = null;
    await expect(loadBuyerPhoto(file)).resolves.toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:http://localhost/photo');
  });
});
