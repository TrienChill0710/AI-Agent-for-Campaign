import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { QrIcon } from '@makeit-pod/core/artwork/layers/qrcode/engine/types';
import {
  createDefaultQrIcon,
  createQrLibraryIcon,
  createQrUploadIcon,
} from '@makeit-pod/core/artwork/layers/qrcode/icons';
import QrcodeIconSection from '../ui/panel/QrcodeIconSection';

const toast = vi.hoisted(() => ({ success: vi.fn(), danger: vi.fn(), warn: vi.fn() }));
vi.mock('@/components/system/Toast/Toast', () => ({ default: toast, toast }));
// The picker has its own queries; here only whether the section opens it matters.
vi.mock('../ui/panel/iconPicker/QrcodeIconPicker', () => ({
  default: ({ isOpen }: { isOpen: boolean }) => (isOpen ? <div role='dialog'>picker</div> : null),
}));

const image = {
  name: 'Logo',
  src: 'https://cdn.example.com/media/logo.svg',
  naturalWidth: 10,
  naturalHeight: 10,
  color: '#E4E4E7',
  opacity: 100,
};

function renderSection(icon: QrIcon | null, content = 'https://makeitpod.net') {
  const onChange = vi.fn();
  const view = render(<QrcodeIconSection icon={icon} content={content} onChange={onChange} />);
  return {
    onChange,
    rerender: (next: QrIcon | null) =>
      view.rerender(<QrcodeIconSection icon={next} content={content} onChange={onChange} />),
  };
}

beforeEach(() => vi.clearAllMocks());

describe('QrcodeIconSection', () => {
  it('adds the star at once and opens the picker', () => {
    const { onChange, rerender } = renderSection(null);
    fireEvent.click(screen.getByRole('button', { name: 'Add icon' }));
    expect(onChange).toHaveBeenCalledWith(createDefaultQrIcon());

    rerender(createDefaultQrIcon());
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Choose icon: Star' })).toBeTruthy();
  });

  it('refuses an icon when the link would no longer fit at error correction H', () => {
    const { onChange } = renderSection(null, 'x'.repeat(2000));
    fireEvent.click(screen.getByRole('button', { name: 'Add icon' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(toast.danger).toHaveBeenCalled();
  });

  it('removes the icon', () => {
    const { onChange } = renderSection(createDefaultQrIcon());
    fireEvent.click(screen.getByRole('button', { name: 'Remove icon' }));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('shows no tint row, per the design, for any icon kind', () => {
    const { rerender } = renderSection(createDefaultQrIcon());
    expect(screen.queryByText('E4E4E7', { exact: false })).toBeNull();

    rerender(createQrUploadIcon({ ...image, artworkAssetId: 1, tintable: false }));
    expect(screen.getByRole('button', { name: 'Choose icon: Logo' })).toBeTruthy();

    rerender(createQrLibraryIcon({ ...image, assetId: 7, tintable: true }));
    expect(screen.queryByText('E4E4E7', { exact: false })).toBeNull();
  });
});
