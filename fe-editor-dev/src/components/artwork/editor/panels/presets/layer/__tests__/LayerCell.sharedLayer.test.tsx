import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LayerCell } from '@/components/artwork/editor/panels/presets/layer/LayerCell';
import { LayerTypeIcon } from '@/components/artwork/editor/panels/presets/layer/layerTypeIcons';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';

function text(extra: Record<string, unknown> = {}): ArtworkTextLayer {
  return {
    ...createDefaultArtworkTextLayer({ id: 'txt', x: 0, y: 0, zCoordinate: 1 }),
    name: 'Headline',
    ...extra,
  } as ArtworkTextLayer;
}

function renderCell(layer: ArtworkTextLayer) {
  render(
    <LayerCell
      id={layer.id}
      name='Headline'
      layer={layer}
      isVisible
      isLocked={false}
      rank='single'
      onSelect={() => {}}
      onRename={() => {}}
      onToggleVisibility={() => {}}
      onToggleLock={() => {}}
    />,
  );
  return screen.getByText('Headline');
}

const sharedMarker = () => document.querySelector('svg.lucide-component');

describe('LayerCell — shared layer marker', () => {
  it('paints a shared layer green with the component marker', () => {
    const name = renderCell(text({ sharedLayerId: 'shared-1', isSharedLayer: true }));

    expect(name).toHaveClass('text-(--content-others-component)');
    expect(sharedMarker()).not.toBeNull();
  });

  it('keeps the default look for an unshared or detached layer', () => {
    const name = renderCell(text({ sharedLayerId: 'shared-1', isSharedLayer: false }));

    expect(name).toHaveClass('text-(--content-neutral-strong)');
    expect(sharedMarker()).toBeNull();
  });
});

describe('LayerTypeIcon', () => {
  it('renders at the requested size while keeping the native 12px viewBox', () => {
    const { container } = render(<LayerTypeIcon kind='text' size={18} />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('width', '18');
    expect(svg).toHaveAttribute('height', '18');
    expect(svg).toHaveAttribute('viewBox', '0 0 12 12');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('defaults to 12px', () => {
    const { container } = render(<LayerTypeIcon kind='image' />);
    expect(container.querySelector('svg')).toHaveAttribute('width', '12');
  });
});
