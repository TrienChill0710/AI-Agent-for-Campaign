import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import QrcodeDesignTab from '../ui/panel/QrcodeDesignTab';

const layer = createDefaultArtworkQrcodeLayer({ x: 0, y: 0, zCoordinate: 0, size: 100 });
const selection = vi.hoisted(() => ({ layer: null as unknown }));
selection.layer = layer;

vi.mock('@/hooks/editor/useRecentColors', () => ({
  useRecentColors: () => ({ colors: [], addColor: () => undefined }),
}));

vi.mock('../ui/useQrcodeLayerActions', () => ({
  useQrcodeLayerActions: () => ({
    layer: selection.layer,
    setContent: vi.fn(),
    updateStyle: vi.fn(),
    setIcon: vi.fn(),
  }),
}));
// Sections that read the editor store are covered by their own tests; stub them to titles.
vi.mock('../ui/panel/QrcodeTransformSection', () => ({ default: () => <h3>Transform</h3> }));
vi.mock('@/components/artwork/editor/panels/shared/AppearancesSection', () => ({
  default: () => <h3>Appearances</h3>,
}));
vi.mock('../ui/panel/QrcodeLinkSection', () => ({ default: () => <h3>Link</h3> }));
vi.mock('../ui/panel/QrcodeIconSection', () => ({ default: () => <h3>Icon</h3> }));

describe('QrcodeDesignTab', () => {
  it('lists the sections in the design order with the design labels', () => {
    render(<QrcodeDesignTab />);
    const titles = [
      'Transform',
      'Appearances',
      'Link',
      'Icon',
      'Shape',
      'Dot',
      'Corner border',
      'Corner dot',
    ];
    const nodes = titles.map((title) => screen.getByText(title, { exact: true }));
    for (let i = 1; i < nodes.length; i += 1) {
      // DOCUMENT_POSITION_FOLLOWING: each title comes after the previous one.
      expect(nodes[i - 1].compareDocumentPosition(nodes[i]) & 4).toBe(4);
    }
  });

  it('keeps every style section open, with a colour row except for Shape', () => {
    render(<QrcodeDesignTab />);
    expect(screen.queryByRole('button', { name: /^(Expand|Collapse) / })).toBeNull();
    expect(screen.getByRole('button', { name: /Shape style/ })).toBeTruthy();
    // Dot, Corner border and Corner dot each show their black default colour.
    expect(screen.getAllByText('000000', { exact: false })).toHaveLength(3);
  });

  it('keeps one style picker open at a time, also when opened from the keyboard', () => {
    render(<QrcodeDesignTab />);
    const field = (name: string) => screen.getByRole('button', { name });
    fireEvent.click(field('Dot style: Classic'));
    // A click on the trigger, as Enter/Space on a focused button dispatches.
    fireEvent.click(field('Corner dot style: Square'));
    expect(field('Dot style: Classic').getAttribute('aria-expanded')).toBe('false');
    expect(field('Corner dot style: Square').getAttribute('aria-expanded')).toBe('true');
  });

  it('closes an open style picker when another QR code is selected', () => {
    const view = render(<QrcodeDesignTab />);
    const dotField = () => screen.getByRole('button', { name: 'Dot style: Classic' });
    fireEvent.click(dotField());
    expect(dotField().getAttribute('aria-expanded')).toBe('true');

    selection.layer = { ...layer, id: 'another-qr' };
    view.rerender(<QrcodeDesignTab />);
    expect(dotField().getAttribute('aria-expanded')).toBe('false');

    // Back on the first code, its picker stays closed.
    selection.layer = layer;
    view.rerender(<QrcodeDesignTab />);
    expect(dotField().getAttribute('aria-expanded')).toBe('false');
  });
});
