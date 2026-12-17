import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import type { ArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import WordcloudPersonalizeTab from '../ui/panel/WordcloudPersonalizeTab';

const state = vi.hoisted(() => ({
  layer: null as unknown as ArtworkWordcloudLayer,
  updateLayer: vi.fn(),
}));

vi.mock('@/hooks/artwork/editor/useSelectedLayer', () => ({
  useSelectedLayer: () => ({ selectedLayoutId: 'layout-1', selectedLayer: state.layer }),
}));
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: { getState: () => ({ updateLayer: state.updateLayer }) },
}));

const applied = (): ArtworkWordcloudLayer =>
  state.updateLayer.mock.calls[0][2](state.layer) as ArtworkWordcloudLayer;

beforeEach(() => {
  state.layer = createDefaultArtworkWordcloudLayer({ x: 0, y: 0, zCoordinate: 0, id: 'wc1' });
  state.updateLayer.mockClear();
});

describe('WordcloudPersonalizeTab', () => {
  it('is on by default and a toggle writes personalize.enabled in one command', () => {
    render(<WordcloudPersonalizeTab />);
    expect(screen.getByText('Buyers can enter the words they want')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Personalize text'));
    expect(state.updateLayer).toHaveBeenCalledTimes(1);
    expect(applied().wordcloud).toEqual({
      ...state.layer.wordcloud,
      personalize: { enabled: false },
    });
  });

  it('off shows the empty state, whose button turns it back on', () => {
    state.layer.wordcloud.personalize.enabled = false;
    render(<WordcloudPersonalizeTab />);
    expect(screen.getByText("Buyers can't customize their word cloud")).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Personalize word cloud' }));
    expect(applied().wordcloud.personalize.enabled).toBe(true);
  });
});
