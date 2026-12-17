import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ArtworkCanvasOverlays from '@/components/artwork/editor/canvas/ArtworkCanvasOverlays';
import type { LayoutPreview } from '@/utils/artworkEditor.util';

function preview(overrides: Partial<LayoutPreview> = {}): LayoutPreview {
  return {
    direction: 'right',
    rect: { xCoordinate: 750, yCoordinate: 40, width: 500, height: 400 },
    title: 'Layout #2',
    snapshot: null,
    ...overrides,
  };
}

const ghost = () => screen.getByText('Layout #2').parentElement as HTMLElement;

describe('ArtworkCanvasOverlays', () => {
  it('renders nothing without a preview', () => {
    const { container } = render(<ArtworkCanvasOverlays layoutPreview={null} zoom={1} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('places the ghost over the upcoming layout rect and ignores pointer events', () => {
    render(<ArtworkCanvasOverlays layoutPreview={preview()} zoom={1} />);

    expect(ghost()).toHaveStyle({ left: '750px', top: '40px', width: '500px', height: '400px' });
    expect(ghost().className).toContain('pointer-events-none');
  });

  it('shows the upcoming layout name above the ghost at a constant on-screen size', () => {
    render(<ArtworkCanvasOverlays layoutPreview={preview()} zoom={0.5} />);

    expect(screen.getByText('Layout #2')).toHaveStyle({ top: '-44px', transform: 'scale(2)' });
  });

  it('keeps the border two on-screen pixels wide at any zoom', () => {
    render(<ArtworkCanvasOverlays layoutPreview={preview()} zoom={0.5} />);

    const border = ghost().querySelector('.border-solid') as HTMLElement;
    expect(border).toHaveStyle({ transform: 'scale(2)', width: '50%', height: '50%' });
    expect(border.className).toContain('border-2');
  });

  it('renders only the border and the name until the snapshot is ready', () => {
    render(<ArtworkCanvasOverlays layoutPreview={preview()} zoom={1} />);

    expect(ghost().querySelector('canvas')).toBeNull();
    expect(ghost().children).toHaveLength(2);
  });

  it('mounts the background at full opacity and the layers at 40%', () => {
    const background = document.createElement('canvas');
    const layers = document.createElement('canvas');
    render(
      <ArtworkCanvasOverlays
        layoutPreview={preview({ snapshot: { background, layers } })}
        zoom={1}
      />,
    );

    expect(ghost().contains(background)).toBe(true);
    expect(ghost().contains(layers)).toBe(true);
    expect(background.parentElement?.className).not.toContain('opacity-40');
    expect(layers.parentElement?.className).toContain('opacity-40');
    expect(layers).toHaveStyle({ width: '100%', height: '100%', display: 'block' });
  });

  it('renders the layers alone when the layout has no background canvas', () => {
    const layers = document.createElement('canvas');
    render(
      <ArtworkCanvasOverlays
        layoutPreview={preview({ snapshot: { background: null, layers } })}
        zoom={1}
      />,
    );

    expect(ghost().querySelectorAll('canvas')).toHaveLength(1);
    expect(ghost().contains(layers)).toBe(true);
  });

  it('swaps the canvases when the snapshot changes and releases them on removal', () => {
    const first = document.createElement('canvas');
    const second = document.createElement('canvas');
    const { rerender } = render(
      <ArtworkCanvasOverlays
        layoutPreview={preview({ snapshot: { background: null, layers: first } })}
        zoom={1}
      />,
    );

    rerender(
      <ArtworkCanvasOverlays
        layoutPreview={preview({ snapshot: { background: null, layers: second } })}
        zoom={1}
      />,
    );
    expect(first.isConnected).toBe(false);
    expect(second.isConnected).toBe(true);

    rerender(<ArtworkCanvasOverlays layoutPreview={null} zoom={1} />);
    expect(second.parentElement).toBeNull();
  });
});
