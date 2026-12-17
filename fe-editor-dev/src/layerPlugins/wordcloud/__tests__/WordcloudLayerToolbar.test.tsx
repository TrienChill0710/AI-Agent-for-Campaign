import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import WordcloudLayerToolbar from '../ui/WordcloudLayerToolbar';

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

const layer = createDefaultArtworkWordcloudLayer({ x: 0, y: 0, zCoordinate: 0, id: 'wc1' });

function renderToolbar() {
  const props = {
    layer,
    activeLayoutId: 'lay-1',
    primarySelectedLayerId: 'wc1',
    anchor: { x: 0, y: 0 },
    onDelete: vi.fn(),
    onDuplicate: vi.fn(),
  };
  return render(<WordcloudLayerToolbar {...(props as any)} />);
}

beforeEach(() => fit.mockClear());

describe('WordcloudLayerToolbar', () => {
  it('orders share, fit, delete, duplicate, more', () => {
    renderToolbar();
    const labels = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(labels).toEqual(['Create shared layer', 'Fit to layout', 'Delete', 'Duplicate', 'More']);
  });

  it('fit makes the largest square (the cloud board is square)', () => {
    renderToolbar();
    fireEvent.click(screen.getByLabelText('Fit to layout'));
    expect(fit).toHaveBeenCalledWith('lay-1', 'wc1', 1);
  });
});
