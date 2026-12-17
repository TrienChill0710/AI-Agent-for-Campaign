import { act, fireEvent, render, screen } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addStarMapCustomTheme } from '@makeit-pod/core/artwork/layers/starmap/commands';
import { createDefaultArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/defaults';
import type { ArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import StarMapEditStyleFlyout from '../StarMapEditStyleFlyout';

let layer: ArtworkStarMapLayer;

vi.mock('../useStarMapUpdate', () => ({
  useStarMapUpdate: () => ({
    layer,
    layers: [layer],
    update: (edit: (l: ArtworkStarMapLayer) => ArtworkStarMapLayer) => {
      layer = edit(layer);
    },
  }),
}));
vi.mock('@/components/editor/panels/PanelPopover', () => ({
  PanelPopover: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('../StarMapPreviewImage', () => ({ default: () => null }));
vi.mock('../StarMapColorField', () => ({ default: () => null }));

const nameOf = (id: string) =>
  layer.starMap.personalize.customThemes.find((theme) => theme.id === id)?.name;

const renderFlyout = (themeId: string) =>
  render(<StarMapEditStyleFlyout themeId={themeId} triggerRef={{ current: null }} />);

describe('StarMapEditStyleFlyout theme name', () => {
  beforeEach(() => {
    layer = addStarMapCustomTheme(
      createDefaultArtworkStarMapLayer({ x: 0, y: 0, zCoordinate: 0 }),
      { src: 'media/1/sky.png', width: 2, height: 1 },
    );
  });

  it('renames an uploaded theme on Enter', () => {
    renderFlyout('custom-1');
    const input = screen.getByRole('textbox', { name: 'Theme name' });
    expect(input).toHaveValue('Untitled');
    act(() => input.focus());
    fireEvent.change(input, { target: { value: 'Our night' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input).not.toHaveFocus();
    expect(nameOf('custom-1')).toBe('Our night');
  });

  it('trims the name and keeps the old one when left blank', () => {
    renderFlyout('custom-1');
    const input = screen.getByRole('textbox', { name: 'Theme name' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '  Our night  ' } });
    fireEvent.blur(input);
    expect(nameOf('custom-1')).toBe('Our night');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.blur(input);
    expect(nameOf('custom-1')).toBe('Our night');
    expect(input).toHaveAttribute('maxLength', '255');
  });

  it('drops the edit on Escape', () => {
    renderFlyout('custom-1');
    const input = screen.getByRole('textbox', { name: 'Theme name' });
    act(() => input.focus());
    fireEvent.change(input, { target: { value: 'Our night' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).not.toHaveFocus();
    expect(nameOf('custom-1')).toBe('Untitled');
  });

  it('keeps a name typed when the flyout closes mid-edit', () => {
    const { unmount } = renderFlyout('custom-1');
    const input = screen.getByRole('textbox', { name: 'Theme name' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'Our night' } });
    unmount();
    expect(nameOf('custom-1')).toBe('Our night');
  });

  it('shows a preset theme name as plain text', () => {
    renderFlyout('dark');
    expect(screen.queryByRole('textbox', { name: 'Theme name' })).toBeNull();
    expect(screen.getByText('Dark')).toBeInTheDocument();
  });
});
