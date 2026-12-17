import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import { layoutInputsHash } from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-inputs-hash';
import { WcDirection } from '@makeit-pod/core/artwork/layers/wordcloud/engine/wordcloud.enum';
import type { ArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import WordcloudDesignTab from '../ui/panel/WordcloudDesignTab';
import { WC_MESSAGES } from '../ui/panel/wordcloud-panel-options';
import { WcRelayoutOutcome } from '../ui/wordcloud-ui.enum';

type FieldProps = { color: string; onChange: (patch: { color?: string }) => void };

const state = vi.hoisted(() => ({
  layer: null as unknown as ArtworkWordcloudLayer,
  updateLayer: vi.fn(),
  relayout: vi.fn<(patch: object) => Promise<WcRelayoutOutcome>>(),
  fields: [] as FieldProps[],
}));

vi.mock('@/hooks/artwork/editor/useSelectedLayer', () => ({
  useSelectedLayer: () => ({ selectedLayoutId: 'layout-1', selectedLayer: state.layer }),
}));
vi.mock('@/hooks/artwork/editor/useSelectedArtworkTransformLayer', () => ({
  useSelectedArtworkTransformLayer: () => ({
    selectedLayoutId: null,
    selectedTransformLayer: null,
  }),
}));
vi.mock('../ui/useWordcloudRelayout', () => ({
  useWordcloudRelayout: () => ({ relayout: state.relayout }),
}));
const nothing = vi.hoisted(() => () => ({ default: () => null }));
vi.mock('@/components/artwork/editor/panels/text/FontFamilyPicker', nothing);
vi.mock('@/components/artwork/editor/panels/shared/LayerTransformSection', nothing);
vi.mock('@/components/artwork/editor/panels/shared/AppearancesSection', nothing);
vi.mock('@/components/artwork/editor/panels/shared/SolidColorPickerField', () => ({
  default: (props: FieldProps) => {
    state.fields.push(props);
    return null;
  },
}));
vi.mock('@/components/editor/panels/PanelPopover', () => ({
  PanelPopover: ({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) =>
    isOpen ? children : null,
}));
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: { getState: () => ({ updateLayer: state.updateLayer }) },
}));

const flushBatch = () => act(() => vi.advanceTimersByTime(200));

/** Types a value into a Word setting number field and leaves it (the field commits on blur). */
function typeInto(name: string, value: number) {
  const field = screen.getByRole('textbox', { name });
  fireEvent.change(field, { target: { value: String(value) } });
  fireEvent.blur(field);
}

beforeEach(() => {
  vi.useFakeTimers();
  state.layer = createDefaultArtworkWordcloudLayer({ x: 0, y: 0, zCoordinate: 0, id: 'wc1' });
  state.updateLayer.mockClear();
  state.relayout.mockReset();
  state.relayout.mockResolvedValue(WcRelayoutOutcome.APPLIED);
  state.fields.length = 0;
});
afterEach(() => vi.useRealTimers());

describe('WordcloudDesignTab', () => {
  it('renders every section', () => {
    render(<WordcloudDesignTab />);
    for (const title of [
      'Content',
      'Word setting',
      'Shape',
      'Direction',
      'Main word color',
      'Other words color',
      'Background color',
    ]) {
      expect(screen.getByText(title)).toBeTruthy();
    }
  });

  it('a colour change is one paint command and never lays out', () => {
    render(<WordcloudDesignTab />);
    // fields: main word (single) then background; other words default to Mix.
    act(() => state.fields[0].onChange({ color: '#123456' }));
    expect(state.updateLayer).toHaveBeenCalledTimes(1);
    const next = state.updateLayer.mock.calls[0][2](state.layer) as ArtworkWordcloudLayer;
    expect(next.wordcloud.mainColor.color).toBe('#123456');
    expect(next.wordcloud.layout).toBe(state.layer.wordcloud.layout);
    flushBatch();
    expect(state.relayout).not.toHaveBeenCalled();
  });

  it('field edits in a burst lay out once, min dragging max along', () => {
    render(<WordcloudDesignTab />);
    typeInto('Max words', 81);
    typeInto('Min size', 90);
    expect(state.relayout).not.toHaveBeenCalled();
    flushBatch();
    expect(state.relayout).toHaveBeenCalledTimes(1);
    // min past max moves max with it (default max is 80)
    expect(state.relayout).toHaveBeenCalledWith({ maxWords: 81, minSize: 90, maxSize: 90 });
  });

  it('Generate takes along a layout edit still waiting in the batch', async () => {
    render(<WordcloudDesignTab />);
    typeInto('Max words', state.layer.wordcloud.maxWords + 1);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    });
    flushBatch();
    expect(state.relayout).toHaveBeenCalledTimes(1);
    expect(state.relayout.mock.calls[0]).toEqual([
      expect.objectContaining({
        maxWords: state.layer.wordcloud.maxWords + 1,
        mainWords: ['FAMILY'],
      }),
    ]);
  });

  it('a direction picked in the picker lays out with it', () => {
    render(<WordcloudDesignTab />);
    fireEvent.click(screen.getByRole('button', { name: 'Direction style: Random' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Vertical 1' })[0]);
    flushBatch();
    expect(state.relayout).toHaveBeenCalledWith({ direction: WcDirection.VERTICAL_1 });
  });

  it('says so when the current layout has no main word', () => {
    const config = state.layer.wordcloud;
    state.layer = {
      ...state.layer,
      wordcloud: {
        ...config,
        layout: {
          inputsHash: layoutInputsHash(config),
          board: 500,
          placements: [[1, 40, 0, 1, 1]],
        },
      },
    };
    render(<WordcloudDesignTab />);
    expect(screen.getByText(WC_MESSAGES.mainNotFit)).toBeTruthy();
  });

  it('no notice for a fresh layer (no layout yet)', () => {
    render(<WordcloudDesignTab />);
    expect(screen.queryByText(WC_MESSAGES.mainNotFit)).toBeNull();
  });

  it('a batch waiting when another layer is selected goes to the layer it was made on', () => {
    const a = state.layer;
    const { rerender } = render(<WordcloudDesignTab />);
    typeInto('Max words', state.layer.wordcloud.maxWords + 1);
    state.layer = createDefaultArtworkWordcloudLayer({ x: 0, y: 0, zCoordinate: 0, id: 'wc2' });
    state.layer = { ...state.layer, wordcloud: { ...state.layer.wordcloud, maxWords: 10 } };
    rerender(<WordcloudDesignTab />);
    // sent at once by the unmounting sections of layer A, with A's value
    expect(state.relayout).toHaveBeenCalledTimes(1);
    expect(state.relayout).toHaveBeenCalledWith({ maxWords: a.wordcloud.maxWords + 1 });
    // layer B shows its own value, not A's pending one
    expect(screen.getByRole('textbox', { name: 'Max words' })).toHaveValue('10');
    flushBatch();
    expect(state.relayout).toHaveBeenCalledTimes(1);
  });

  it('a field edit while Generate computes keeps the new words in the next request', async () => {
    state.relayout.mockImplementationOnce(() => new Promise(() => {}));
    render(<WordcloudDesignTab />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    });
    typeInto('Max words', state.layer.wordcloud.maxWords + 1);
    flushBatch();
    expect(state.relayout).toHaveBeenCalledTimes(2);
    expect(state.relayout.mock.calls[1][0]).toMatchObject({
      mainWords: ['FAMILY'],
      maxWords: state.layer.wordcloud.maxWords + 1,
    });
  });

  it('a failed Generate says so once', async () => {
    state.relayout.mockResolvedValueOnce(WcRelayoutOutcome.FAILED);
    render(<WordcloudDesignTab />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    });
    expect(screen.getAllByText(WC_MESSAGES.layoutFailed)).toHaveLength(1);
  });

  it('a failed layout edit says so', async () => {
    state.relayout.mockResolvedValueOnce(WcRelayoutOutcome.FAILED);
    render(<WordcloudDesignTab />);
    typeInto('Max words', state.layer.wordcloud.maxWords + 1);
    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.getByText(WC_MESSAGES.layoutFailed)).toBeTruthy();
  });
});
