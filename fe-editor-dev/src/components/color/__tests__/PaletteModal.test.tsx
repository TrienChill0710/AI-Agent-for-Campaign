import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PaletteModal from '@/components/color/PaletteModal';

vi.mock('@/hooks/useRecentlyUsed', () => ({
  useRecentlyUsed: () => ({ items: [], push: vi.fn(), remove: vi.fn() }),
}));

const open = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PaletteModal isOpen onClose={vi.fn()} onSave={vi.fn()} />
    </QueryClientProvider>,
  );

describe('PaletteModal', () => {
  it('caps the collection name at 100 characters', () => {
    open();

    expect(screen.getByLabelText('Collection name')).toHaveAttribute('maxLength', '100');
  });

  it('falls back to the default name when only spaces were typed', () => {
    open();
    const field = screen.getByLabelText('Collection name');

    fireEvent.change(field, { target: { value: '   ' } });
    fireEvent.blur(field);

    expect(field).toHaveValue('');
    expect(field).toHaveAttribute('placeholder', 'Untitled Collection');
  });

  it('counts the colors with the right plural', () => {
    Element.prototype.scrollTo = vi.fn();
    open();
    expect(screen.getByText('0 color created')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'New color' }));
    expect(screen.getByText('1 color created')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'New color' }));
    expect(screen.getByText('2 colors created')).toBeInTheDocument();
  });
});

describe('PaletteModal colour picker', () => {
  it('closes only the picker on the first Esc', () => {
    Element.prototype.scrollTo = vi.fn();
    const onClose = vi.fn();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <PaletteModal isOpen onClose={onClose} onSave={vi.fn()} />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'New color' }));
    expect(document.querySelector('[data-color-picker-modal]')).not.toBeNull();

    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });

    expect(document.querySelector('[data-color-picker-modal]')).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText('1 color created')).toBeInTheDocument();
  });

  it('draws the swatch over a checkerboard', () => {
    Element.prototype.scrollTo = vi.fn();
    open();

    fireEvent.click(screen.getByRole('button', { name: 'New color' }));

    expect(screen.getByRole('button', { name: /^Edit #/ }).style.background).toContain(
      'repeating-conic-gradient',
    );
  });
});
