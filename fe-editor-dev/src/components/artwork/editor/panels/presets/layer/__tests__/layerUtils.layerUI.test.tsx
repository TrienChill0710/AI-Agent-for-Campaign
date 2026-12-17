import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/defaults';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { getLayerName } from '@/components/artwork/editor/panels/presets/layer/layerName';
import { LayerThumbnail } from '@/components/artwork/editor/panels/presets/layer/LayerThumbnail';
import { resolveLayerTypeIconKind } from '@/components/artwork/editor/panels/presets/layer/layerTypeIcons';

const BADGE_TYPE = 'ACME_BADGE';

// A plugin kind is only known through its layer UI; the stand-in answers for badge layers.
vi.mock('@/components/artwork/editor/layers/layerUIOf', () => ({
  layerUIOf: (layer: { type?: string }) =>
    layer.type === BADGE_TYPE
      ? { kind: 'acme.badge', label: 'Badge', icon: () => <svg data-testid='badge-icon' /> }
      : undefined,
}));

const badge = { id: 'b1', type: BADGE_TYPE } as unknown as ArtworkPersistedLayer;

describe('layer tree rows of plugin kinds', () => {
  it('shows the plugin layer UI icon', () => {
    const { getByTestId } = render(<LayerThumbnail layer={badge} />);

    expect(getByTestId('badge-icon')).toBeInTheDocument();
  });

  it('names an unnamed plugin layer by its layer UI label', () => {
    expect(getLayerName(badge, [badge])).toBe('Badge');
  });

  it('keeps a layer name over the label', () => {
    const named = { ...badge, name: 'Gold badge' } as ArtworkPersistedLayer;

    expect(getLayerName(named, [named])).toBe('Gold badge');
  });

  it('keeps the star map row icon', () => {
    const starMap = createDefaultArtworkStarMapLayer({ x: 0, y: 0, zCoordinate: 1, diameter: 100 });

    expect(resolveLayerTypeIconKind(starMap)).toBe('starmap');
  });

  it('shows the default icon for a layer of a kind the editor lacks', () => {
    const unknown = { id: 'unknown-7', type: 'UNKNOWN_KIND', zCoordinate: 1, raw: {} };
    const { container } = render(
      <LayerThumbnail layer={unknown as unknown as ArtworkPersistedLayer} />,
    );

    expect(container.querySelector('svg')).toHaveAttribute('viewBox', '0 0 16 16');
  });
});
