import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import type { ArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import WordcloudBuyerPreviewPanel from '../ui/panel/WordcloudBuyerPreviewPanel';
import { WC_MESSAGES } from '../ui/panel/wordcloud-panel-options';

const state = vi.hoisted(() => ({
  layer: null as unknown as ArtworkWordcloudLayer,
  updateLayer: vi.fn(),
  stageLayers: [] as unknown[],
}));

vi.mock('@/hooks/artwork/editor/useSelectedLayer', () => ({
  useSelectedLayer: () => ({ selectedLayoutId: 'layout-1', selectedLayer: state.layer }),
}));
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: Object.assign(
    (selector: (s: unknown) => unknown) => selector({ layoutItems: [{ id: 'layout-1' }] }),
    { getState: () => ({ updateLayer: state.updateLayer }) },
  ),
}));
vi.mock('@/components/artwork/editor/panels/shared/buyerPreview/useBuyerPreviewPlacement', () => ({
  useBuyerPreviewPlacement: () => ({ frameRef: { current: null }, onPointerDown: vi.fn() }),
}));
vi.mock('@/components/artwork/editor/panels/shared/buyerPreview/resolvePreviewLayers', () => ({
  resolvePreviewLayers: (_layout: unknown, layer: unknown) => [layer],
}));
vi.mock('@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewLayoutStage', () => ({
  default: ({ layers }: { layers: unknown[] }) => {
    state.stageLayers = layers;
    return null;
  },
}));

const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const typeTag = (label: string, text: string) => {
  fireEvent.change(field(label), { target: { value: text } });
  fireEvent.keyDown(field(label), { key: 'Enter' });
};
const flush = () => act(() => void vi.advanceTimersByTime(400));
const shown = () => state.stageLayers[0] as ArtworkWordcloudLayer;

beforeEach(() => {
  vi.useFakeTimers();
  state.layer = createDefaultArtworkWordcloudLayer({ x: 0, y: 0, zCoordinate: 0, id: 'wc1' });
  state.updateLayer.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('WordcloudBuyerPreviewPanel', () => {
  it("shows the seller's cloud until the buyer gives words", () => {
    render(<WordcloudBuyerPreviewPanel />);
    flush();
    expect(shown()).toBe(state.layer);
  });

  it('buyer words re-draw the cloud after a pause, never touching the layer', () => {
    render(<WordcloudBuyerPreviewPanel />);
    typeTag('Enter main word', 'Smith');
    typeTag('Enter other words', 'Summer 24');
    expect(shown()).toBe(state.layer);
    flush();
    expect(shown().wordcloud).toEqual({
      ...state.layer.wordcloud,
      mainWords: ['Smith'],
      words: ['Summer 24'],
    });
    expect(state.updateLayer).not.toHaveBeenCalled();
  });

  it('applies the seller rules to buyer words', () => {
    render(<WordcloudBuyerPreviewPanel />);
    typeTag('Enter main word', 'Café');
    expect(screen.getByText(WC_MESSAGES.mainInvalid)).toBeTruthy();
    flush();
    expect(shown().wordcloud.mainWords).toEqual(state.layer.wordcloud.mainWords);
  });

  it('personalize off shows the board without inputs', () => {
    state.layer.wordcloud.personalize.enabled = false;
    render(<WordcloudBuyerPreviewPanel />);
    expect(screen.queryByLabelText('Enter main word')).toBeNull();
  });
});
