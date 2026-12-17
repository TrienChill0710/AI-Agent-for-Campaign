import { fireEvent, render, screen } from '@testing-library/react';
import type React from 'react';
import { describe, expect, it, vi } from 'vitest';
import ArtworkLayoutToolbar from '@/components/artwork/editor/toolbars/layout/ArtworkLayoutToolbar';
import LayoutBackgroundSwatch from '@/components/artwork/editor/toolbars/layout/LayoutBackgroundSwatch';

type Props = React.ComponentProps<typeof ArtworkLayoutToolbar>;

function renderToolbar(overrides: Partial<Props> = {}) {
  const handlers = {
    onCreateSharedLayer: vi.fn(),
    onBackground: vi.fn(),
    onRenameLayout: vi.fn(),
    onAddMask: vi.fn(),
    onDelete: vi.fn(),
    onDuplicate: vi.fn(),
  };
  render(
    <ArtworkLayoutToolbar
      disableDelete={false}
      backgroundColor={{ hex: '#FF0000', alpha: 100 }}
      {...handlers}
      {...overrides}
    />,
  );
  return handlers;
}

const button = (name: string) => screen.getByRole('button', { name });

describe('ArtworkLayoutToolbar', () => {
  it('lists the layout actions in design order without "Create new layout"', () => {
    renderToolbar();

    expect(
      screen.getAllByRole('button').map((element) => element.getAttribute('aria-label')),
    ).toEqual([
      'Create shared layer',
      'Background',
      'Rename',
      'Add mask',
      'Delete layout',
      'More actions',
    ]);
    expect(screen.queryByRole('button', { name: /new layout/i })).toBeNull();
  });

  it('fires the matching handler for each action', () => {
    const handlers = renderToolbar();

    fireEvent.click(button('Create shared layer'));
    fireEvent.click(button('Background'));
    fireEvent.click(button('Rename'));
    fireEvent.click(button('Add mask'));
    fireEvent.click(button('Delete layout'));

    expect(handlers.onCreateSharedLayer).toHaveBeenCalledTimes(1);
    expect(handlers.onBackground).toHaveBeenCalledTimes(1);
    expect(handlers.onRenameLayout).toHaveBeenCalledTimes(1);
    expect(handlers.onAddMask).toHaveBeenCalledTimes(1);
    expect(handlers.onDelete).toHaveBeenCalledTimes(1);
  });

  it('does nothing when "Add mask" has no handler yet', () => {
    renderToolbar({ onAddMask: undefined });

    expect(() => fireEvent.click(button('Add mask'))).not.toThrow();
  });

  it('marks Background as pressed while its panel is open', () => {
    renderToolbar({ isBackgroundPanelOpen: true });

    expect(button('Background')).toHaveAttribute('aria-pressed', 'true');
    expect(button('Rename')).not.toHaveAttribute('aria-pressed');
  });

  it('marks "Create shared layer" as pressed while picking', () => {
    renderToolbar({ isCreateSharedLayerActive: true });

    expect(button('Create shared layer')).toHaveAttribute('aria-pressed', 'true');
    expect(button('Background')).not.toHaveAttribute('aria-pressed');
  });

  it('hides "Create shared layer" without a handler', () => {
    renderToolbar({ onCreateSharedLayer: undefined });

    expect(screen.queryByRole('button', { name: 'Create shared layer' })).toBeNull();
  });

  it('disables delete for the last layout', () => {
    const { onDelete } = renderToolbar({ disableDelete: true });

    fireEvent.click(button('Delete layout'));

    expect(button('Delete layout')).toBeDisabled();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('shows the layout colour in the Background button', () => {
    renderToolbar({ backgroundColor: { hex: '#FF0000', alpha: 50 } });

    const swatch = button('Background').querySelector('span.rounded-full') as HTMLElement;
    expect(swatch).toHaveStyle({ backgroundColor: 'rgba(255, 0, 0, 0.5)' });
  });

  it('keeps toolbar clicks away from the canvas', () => {
    const canvasClick = vi.fn();
    render(
      <div onClick={canvasClick}>
        <ArtworkLayoutToolbar disableDelete={false} backgroundColor={{ hex: '#FF0000' }} />
      </div>,
    );

    fireEvent.click(button('Rename'));

    expect(canvasClick).not.toHaveBeenCalled();
  });
});

describe('LayoutBackgroundSwatch', () => {
  it('renders a colour dot for a visible background', () => {
    const { container } = render(<LayoutBackgroundSwatch color={{ hex: '#00FF00' }} />);

    expect(container.querySelector('svg')).toBeNull();
    expect(container.firstElementChild).toHaveStyle({
      width: '20px',
      height: '20px',
      backgroundColor: 'rgb(0, 255, 0)',
    });
  });

  it('renders the checker icon for a transparent background', () => {
    const { container } = render(<LayoutBackgroundSwatch color={{ hex: '#00FF00', alpha: 0 }} />);

    const icon = container.querySelector('svg');
    expect(icon).toHaveAttribute('width', '20');
    expect(icon?.querySelector('mask')).not.toBeNull();
    expect(container.querySelector('span')).toBeNull();
  });
});
