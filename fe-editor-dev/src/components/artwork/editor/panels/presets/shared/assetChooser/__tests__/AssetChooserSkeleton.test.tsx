import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { COLOR_SWATCH_SIZE } from '@/components/artwork/editor/panels/presets/color/ColorSwatch';
import {
  AssetChooserSkeleton,
  ITEM_TILE_SIZE,
  STRIP_METRICS,
} from '@/components/artwork/editor/panels/presets/shared/assetChooser/AssetChooserCards';

function tiles(container: HTMLElement, size: number): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('[aria-hidden="true"]')).filter(
    (node) => node.style.width === `${size}px` && node.style.height === `${size}px`,
  );
}

describe('AssetChooserSkeleton — strips', () => {
  it('draws as many card tiles per row as the real strip shows', () => {
    const { container } = render(<AssetChooserSkeleton variant='strips' rows={2} />);

    const cards = tiles(container, ITEM_TILE_SIZE);
    expect(cards).toHaveLength(2 * STRIP_METRICS.card.perView);
    expect(cards[0].className).toContain('rounded-xl');
    expect(cards[0].parentElement?.style.gap).toBe(`${STRIP_METRICS.card.gap}px`);
  });

  it('draws round swatches at the swatch strip size', () => {
    const { container } = render(
      <AssetChooserSkeleton variant='strips' rows={3} itemStyle='swatch' />,
    );

    const swatches = tiles(container, COLOR_SWATCH_SIZE);
    expect(swatches).toHaveLength(3 * STRIP_METRICS.swatch.perView);
    expect(swatches[0].className).toContain('rounded-full');
    expect(swatches[0].parentElement?.style.gap).toBe(`${STRIP_METRICS.swatch.gap}px`);
    expect(tiles(container, ITEM_TILE_SIZE)).toHaveLength(0);
  });
});
