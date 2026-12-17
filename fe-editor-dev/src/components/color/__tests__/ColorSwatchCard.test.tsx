import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ColorSwatchCard from '@/components/color/ColorSwatchCard';
import type { SwatchItem } from '@/interfaces/colorAsset.interface';

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

const swatch: SwatchItem = {
  id: 1,
  name: 'Sunset',
  fillType: 'solid',
  hex: '#FF5733',
  opacity: 100,
};

const renderCard = (item: SwatchItem) =>
  render(<ColorSwatchCard item={item} isEditing={false} onSelect={vi.fn()} onChange={vi.fn()} />);

const swatchButton = () => screen.getByRole('button', { name: `Edit ${swatch.hex}` });

describe('ColorSwatchCard', () => {
  it('fills the swatch with its own colour when it has no thumbnail', () => {
    renderCard(swatch);

    expect(swatchButton().style.background).not.toContain('url(');
    expect(swatchButton().style.background).toContain('#FF5733');
  });

  it('keeps showing its colour after a thumbnail is saved, since the thumbnail is a picture apart', () => {
    renderCard({ ...swatch, thumbnailUrl: 'https://cdn/sunset.png' });

    expect(swatchButton().style.background).toContain('#FF5733');
  });

  it('shows the gradient when there is no thumbnail', () => {
    renderCard({
      ...swatch,
      fillType: 'gradient',
      gradient: {
        start: { color: '#FF0000', opacity: 100 },
        end: { color: '#0000FF', opacity: 100 },
      },
    });

    expect(swatchButton().style.background).toContain('linear-gradient');
  });
});
