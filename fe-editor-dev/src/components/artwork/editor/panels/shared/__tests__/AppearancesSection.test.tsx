import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const store = () => useArtworkEditorStore.getState();

beforeEach(() => {
  store().hydrate({
    layoutItems: [
      {
        id: 'layout-1',
        name: 'layout-1',
        xCoordinate: 0,
        yCoordinate: 0,
        width: 500,
        height: 500,
        zCoordinate: 1,
        hidden: false,
        locked: false,
        background: { ...DEFAULT_LAYOUT_BACKGROUND },
        layers: [
          {
            ...createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 }),
            id: 't1',
            opacity: 40,
          },
        ],
      },
    ],
    activeLayoutId: 'layout-1',
    selectedLayoutIds: ['layout-1'],
  });
  useArtworkEditorStore.setState({ selectedLayers: [], primarySelectedLayerId: null });
});

describe('AppearancesSection', () => {
  it('shows the opacity slider and value for a selected layer', () => {
    store().selectLayer('layout-1', 't1', 'text');
    render(<AppearancesSection />);
    expect(screen.getByText('Appearances')).toBeTruthy();
    expect(screen.getByRole('slider', { name: 'Opacity' })).toBeTruthy();
    expect((screen.getByRole('textbox', { name: 'Opacity value' }) as HTMLInputElement).value).toBe(
      '40',
    );
  });

  it('renders nothing when nothing is selected', () => {
    const { container } = render(<AppearancesSection />);
    expect(container.childElementCount).toBe(0);
  });
});
