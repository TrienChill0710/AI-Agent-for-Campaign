import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QrIconKind } from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import { createDefaultQrIcon } from '@makeit-pod/core/artwork/layers/qrcode/icons';
import {
  fromLibraryChoice,
  fromPattern,
  qrIconChoiceKey,
  toQrIcon,
} from '../ui/panel/iconPicker/qrcodeIconChoice';
import { useRecentQrcodeIcons } from '../ui/panel/iconPicker/useRecentQrcodeIcons';
import { loadImageSize } from '@/lib/artwork/imageCache';

vi.mock('@/lib/artwork/imageCache', () => ({
  loadImageSize: vi.fn(async () => ({ width: 200, height: 100 })),
}));

const pattern = fromPattern({ id: 42, name: 'Logo', url: 'https://cdn.example.com/logo.png' });
const vector = fromLibraryChoice({
  id: 7,
  name: 'Heart',
  src: 'https://cdn.example.com/heart.svg',
  isMonochrome: true,
});

describe('QR icon choices', () => {
  it('turns an uploaded pattern into an untinted, measured upload icon', async () => {
    const icon = await toQrIcon(pattern, createDefaultQrIcon());
    expect(icon).toMatchObject({
      kind: QrIconKind.UPLOAD,
      artworkAssetId: 42,
      name: 'Logo',
      naturalWidth: 200,
      naturalHeight: 100,
      tintable: false,
      color: '#E4E4E7',
    });
    expect(qrIconChoiceKey(icon)).toBe(pattern.key);
  });

  it('draws a chosen library vector in its own colours (the panel has no tint control)', async () => {
    const current = { ...createDefaultQrIcon(), color: '#1188FF', opacity: 50 };
    const icon = await toQrIcon(vector, current);
    expect(icon).toMatchObject({
      kind: QrIconKind.LIBRARY,
      assetId: 7,
      tintable: false,
      color: '#1188FF',
      opacity: 50,
    });
    expect(qrIconChoiceKey(icon)).toBe(vector.key);
    expect(qrIconChoiceKey(createDefaultQrIcon())).toBeNull();
  });

  it('refuses an image whose size cannot be read instead of guessing 1×1', async () => {
    vi.mocked(loadImageSize).mockResolvedValueOnce(null);
    await expect(toQrIcon(pattern, null)).rejects.toThrow();
    vi.mocked(loadImageSize).mockRejectedValueOnce(new Error('network'));
    await expect(toQrIcon(vector, null)).rejects.toThrow();
  });
});

describe('useRecentQrcodeIcons', () => {
  beforeEach(() => localStorage.clear());

  it('keeps chosen icons newest first without duplicates, across mounts', () => {
    const { result } = renderHook(() => useRecentQrcodeIcons());
    act(() => result.current.push(pattern));
    act(() => result.current.push(vector));
    act(() => result.current.push(pattern));
    expect(result.current.recent.map((choice) => choice.key)).toEqual([pattern.key, vector.key]);

    const remounted = renderHook(() => useRecentQrcodeIcons());
    expect(remounted.result.current.recent).toEqual(result.current.recent);
  });
});
