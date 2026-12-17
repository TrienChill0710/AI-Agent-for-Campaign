import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import QrcodePersonalizeTab from '../ui/panel/QrcodePersonalizeTab';

const updatePersonalize = vi.fn();
const current = vi.hoisted(() => ({ layer: null as unknown }));
const toast = vi.hoisted(() => ({ success: vi.fn(), danger: vi.fn(), warn: vi.fn() }));

vi.mock('@/components/system/Toast/Toast', () => ({ default: toast, toast }));
vi.mock('../ui/useQrcodeLayerActions', () => ({
  useQrcodeLayerActions: () => ({ layer: current.layer, updatePersonalize }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  current.layer = createDefaultArtworkQrcodeLayer({ x: 0, y: 0, zCoordinate: 0, size: 100 });
});

describe('QrcodePersonalizeTab', () => {
  it('refuses buyer logos when the link does not fit error correction H', () => {
    const layer = createDefaultArtworkQrcodeLayer({ x: 0, y: 0, zCoordinate: 0, size: 100 });
    // 1500 UTF-8 bytes: fits level M (2331) but not H (1273).
    current.layer = { ...layer, qrcode: { ...layer.qrcode, content: 'ệ'.repeat(500) } };
    render(<QrcodePersonalizeTab />);

    fireEvent.click(screen.getAllByRole('switch')[1]);
    expect(updatePersonalize).not.toHaveBeenCalled();
    expect(toast.danger).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getAllByRole('switch')[0]);
    expect(updatePersonalize).toHaveBeenCalledWith({ link: true });
  });

  it('shows two independent options and no master switch', () => {
    render(<QrcodePersonalizeTab />);
    expect(screen.queryByText('Personalize QR code')).toBeNull();
    expect(screen.getByText('Buyers can add a link to the QR code.')).toBeTruthy();
    expect(screen.getByText('Buyers can add a logo to the center of the QR code.')).toBeTruthy();

    const switches = screen.getAllByRole('switch');
    expect(switches).toHaveLength(2);
    for (const toggle of switches) expect((toggle as HTMLInputElement).disabled).toBe(false);

    fireEvent.click(switches[1]);
    expect(updatePersonalize).toHaveBeenCalledWith({ uploadImage: true });
  });
});
