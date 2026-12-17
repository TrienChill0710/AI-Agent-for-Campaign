import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import QrcodeLayerToolbar from '../ui/QrcodeLayerToolbar';

const fit = vi.hoisted(() => vi.fn());

vi.mock('@/lib/artwork/fitLayerToLayout', () => ({ fitLayerToLayoutContained: fit }));
vi.mock('@/hooks/artwork/editor/useLayerToolbarActions', () => ({
  useLayerToolbarActions: () => ({ shouldHide: false, moreActions: {} }),
}));
vi.mock('@/components/artwork/editor/toolbars/shared/FloatingToolbarShell', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/artwork/editor/toolbars/shared/ObjectMoreMenu', () => ({
  default: () => <button type='button' aria-label='More' />,
}));

const layer = createDefaultArtworkQrcodeLayer({ x: 0, y: 0, zCoordinate: 0, id: 'qr1' });

type RenderOptions = { isSharedLayer?: boolean };

function renderToolbar({ isSharedLayer = false }: RenderOptions = {}) {
  const props = {
    layer,
    activeLayoutId: 'lay-1',
    primarySelectedLayerId: 'qr1',
    anchor: { x: 0, y: 0 },
    isSharedLayer,
    onDelete: vi.fn(),
    onDuplicate: vi.fn(),
    onCreateShareLayer: vi.fn(),
    onDetachShareLayer: vi.fn(),
  };
  render(<QrcodeLayerToolbar {...(props as any)} />);
  return props;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('QrcodeLayerToolbar', () => {
  it('orders share, fit, duplicate, delete, more', () => {
    renderToolbar();
    const labels = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(labels).toEqual(['Create shared layer', 'Fit to layout', 'Duplicate', 'Delete', 'More']);
  });

  it('offers "Create shared layer" for an unshared QR code and calls onCreateShareLayer', () => {
    const props = renderToolbar({ isSharedLayer: false });
    fireEvent.click(screen.getByRole('button', { name: 'Create shared layer' }));

    expect(props.onCreateShareLayer).toHaveBeenCalledTimes(1);
    expect(props.onDetachShareLayer).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Detach shared layer' })).toBeNull();
  });

  it('offers "Detach shared layer" for a shared QR code and calls onDetachShareLayer', () => {
    const props = renderToolbar({ isSharedLayer: true });
    fireEvent.click(screen.getByRole('button', { name: 'Detach shared layer' }));

    expect(props.onDetachShareLayer).toHaveBeenCalledTimes(1);
    expect(props.onCreateShareLayer).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Create shared layer' })).toBeNull();
  });

  it('fit clamps the QR code to a 1:1 square in the active layout', () => {
    renderToolbar();
    fireEvent.click(screen.getByRole('button', { name: 'Fit to layout' }));
    expect(fit).toHaveBeenCalledWith('lay-1', 'qr1', 1);
  });

  it('duplicate and delete invoke their handlers', () => {
    const props = renderToolbar();
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(props.onDuplicate).toHaveBeenCalledTimes(1);
    expect(props.onDelete).toHaveBeenCalledTimes(1);
  });
});
