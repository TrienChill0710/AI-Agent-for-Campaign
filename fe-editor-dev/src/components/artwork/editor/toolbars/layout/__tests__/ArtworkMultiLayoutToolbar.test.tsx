import { fireEvent, render, screen } from '@testing-library/react';
import type React from 'react';
import { describe, expect, it, vi } from 'vitest';
import ArtworkMultiLayoutToolbar from '@/components/artwork/editor/toolbars/layout/ArtworkMultiLayoutToolbar';

type Props = React.ComponentProps<typeof ArtworkMultiLayoutToolbar>;

function renderToolbar(overrides: Partial<Props> = {}) {
  const handlers = { onArrange: vi.fn(), onDelete: vi.fn() };
  render(
    <div>
      <button type='button'>outside</button>
      <ArtworkMultiLayoutToolbar disableDelete={false} {...handlers} {...overrides} />
    </div>,
  );
  return handlers;
}

const arrange = () => screen.getByRole('button', { name: 'Arrange layouts' });
const menu = () => screen.queryByRole('menu');
const openMenu = () => fireEvent.click(arrange());

describe('ArtworkMultiLayoutToolbar', () => {
  it('shows Arrange, delete and more — without the single-layout actions', () => {
    renderToolbar();

    expect(
      screen.getAllByRole('button').map((element) => element.getAttribute('aria-label')),
    ).toEqual([null, 'Arrange layouts', 'Delete selected layouts', 'More actions']);
    expect(arrange()).toHaveTextContent('Arrange');
    expect(menu()).toBeNull();
  });

  it('opens the arrange menu with the three modes', () => {
    renderToolbar();

    openMenu();

    expect(arrange()).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Horizontal',
      'Vertical',
      'Grid',
    ]);
  });

  it.each([
    ['Horizontal', 'horizontal'],
    ['Vertical', 'vertical'],
    ['Grid', 'grid'],
  ])('arranges in %s mode and closes the menu', (label, mode) => {
    const { onArrange } = renderToolbar();
    openMenu();

    fireEvent.click(screen.getByRole('menuitem', { name: label }));

    expect(onArrange).toHaveBeenCalledWith(mode);
    expect(menu()).toBeNull();
    expect(arrange()).not.toHaveAttribute('aria-pressed');
  });

  it('toggles the menu closed from the Arrange button', () => {
    const { onArrange } = renderToolbar();

    openMenu();
    openMenu();

    expect(menu()).toBeNull();
    expect(onArrange).not.toHaveBeenCalled();
  });

  it('closes on an outside press but stays open for a press inside', () => {
    renderToolbar();
    openMenu();

    fireEvent.mouseDown(screen.getByRole('menu'));
    expect(menu()).not.toBeNull();

    fireEvent.mouseDown(screen.getByRole('button', { name: 'outside' }));
    expect(menu()).toBeNull();
  });

  it('closes on Escape and keeps the key from the editor', () => {
    renderToolbar();
    const editorKeyDown = vi.fn();
    document.addEventListener('keydown', editorKeyDown);
    openMenu();

    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(menu()).toBeNull();
    expect(editorKeyDown).not.toHaveBeenCalled();

    fireEvent.keyDown(document.body, { key: 'Escape' });
    document.removeEventListener('keydown', editorKeyDown);
    expect(editorKeyDown).toHaveBeenCalledTimes(1);
  });

  it('leaves other keys alone while the menu is open', () => {
    renderToolbar();
    openMenu();

    fireEvent.keyDown(document.body, { key: 'Enter' });

    expect(menu()).not.toBeNull();
  });

  it('deletes the selected layouts unless delete is disabled', () => {
    const { onDelete } = renderToolbar();
    fireEvent.click(screen.getByRole('button', { name: 'Delete selected layouts' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('disables delete when it would remove every layout', () => {
    const { onDelete } = renderToolbar({ disableDelete: true });

    fireEvent.click(screen.getByRole('button', { name: 'Delete selected layouts' }));

    expect(screen.getByRole('button', { name: 'Delete selected layouts' })).toBeDisabled();
    expect(onDelete).not.toHaveBeenCalled();
  });
});
