import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/defaults';
import WordsearchLayerToolbar from '../ui/WordsearchLayerToolbar';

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
vi.mock('@/components/artwork/editor/toolbars/shared/SharedLayerActionButton', () => ({
  default: () => <button type='button' aria-label='Create shared layer' />,
}));

const layer = createDefaultArtworkWordsearchLayer({ x: 0, y: 0, zCoordinate: 0, id: 'ws1' });

function renderToolbar() {
  const props = {
    layer,
    activeLayoutId: 'lay-1',
    primarySelectedLayerId: 'ws1',
    anchor: { x: 0, y: 0 },
    onDelete: vi.fn(),
    onDuplicate: vi.fn(),
  };
  return render(<WordsearchLayerToolbar {...(props as any)} />);
}

beforeEach(() => fit.mockClear());

describe('WordsearchLayerToolbar', () => {
  it('orders share, fit, delete, duplicate, more', () => {
    renderToolbar();
    const labels = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(labels).toEqual(['Create shared layer', 'Fit to layout', 'Delete', 'Duplicate', 'More']);
  });

  it('fit keeps the grid aspect (columns / rows)', () => {
    renderToolbar();
    fireEvent.click(screen.getByLabelText('Fit to layout'));
    const grid = layer.wordsearch.grid ?? layer.wordsearch;
    expect(fit).toHaveBeenCalledWith('lay-1', 'ws1', grid.columns / grid.rows);
  });
});
