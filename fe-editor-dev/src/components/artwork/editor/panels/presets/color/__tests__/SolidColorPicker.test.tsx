import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';
import SolidColorPicker from '@/components/artwork/editor/panels/presets/color/SolidColorPicker';
import {
  ALL_SOLID_COLORS,
  DEFAULT_SOLID_COLORS,
} from '@/components/artwork/editor/panels/presets/color/solidColors';

vi.mock('@/components/artwork/editor/panels/presets/color/CustomColorPicker', () => ({
  default: ({ color, onChange }: { color: ArtworkColor; onChange: (c: ArtworkColor) => void }) => (
    <button type='button' onClick={() => onChange({ hex: '#ABCDEF', alpha: 40 })}>
      custom {color.hex} {color.alpha}
    </button>
  ),
}));

const EXTRA_COLOR = ALL_SOLID_COLORS.find(
  (solid) => !DEFAULT_SOLID_COLORS.some((preset) => preset.hex === solid.hex),
) as (typeof ALL_SOLID_COLORS)[number];

function renderPicker(
  color: ArtworkColor = { hex: '#FFFFFF', alpha: 100 },
  selection: { selectedColor: ArtworkColor | undefined } = { selectedColor: color },
) {
  const onChange = vi.fn();
  render(
    <SolidColorPicker color={color} selectedColor={selection.selectedColor} onChange={onChange} />,
  );
  return onChange;
}

class FakeResizeObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
});

describe('SolidColorPicker', () => {
  it('shows the custom picker with the current colour and the default swatches', () => {
    renderPicker({ hex: '#FFFFFF', alpha: 80 });

    expect(screen.getByRole('button', { name: 'custom #FFFFFF 80' })).toBeInTheDocument();
    for (const solid of DEFAULT_SOLID_COLORS) {
      expect(screen.getByRole('button', { name: solid.hex })).toBeInTheDocument();
    }
    expect(screen.queryByRole('button', { name: EXTRA_COLOR.hex })).toBeNull();
  });

  it('picks a swatch at full opacity', () => {
    const onChange = renderPicker({ hex: '#FFFFFF', alpha: 30 });

    fireEvent.click(screen.getByRole('button', { name: '#000000' }));

    expect(onChange).toHaveBeenCalledWith({ hex: '#000000', alpha: 100 });
  });

  it('forwards changes from the custom picker', () => {
    const onChange = renderPicker();

    fireEvent.click(screen.getByRole('button', { name: /^custom/ }));

    expect(onChange).toHaveBeenCalledWith({ hex: '#ABCDEF', alpha: 40 });
  });

  it('marks the swatch matching the selected colour, ignoring case', () => {
    renderPicker({ hex: '#ffffff', alpha: 100 });

    expect(screen.getByRole('button', { name: '#FFFFFF' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '#000000' })).not.toHaveAttribute('aria-pressed');
  });

  it('marks no swatch when nothing is selected', () => {
    renderPicker({ hex: '#FFFFFF', alpha: 0 }, { selectedColor: undefined });

    expect(screen.queryByRole('button', { pressed: true })).toBeNull();
  });

  it('"View all" lists every solid colour and "Back" returns to the picker', () => {
    const onChange = renderPicker();

    fireEvent.click(screen.getByRole('button', { name: 'View all' }));

    expect(screen.queryByRole('button', { name: /^custom/ })).toBeNull();
    expect(screen.getByText('Solid colors')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: EXTRA_COLOR.hex }));
    expect(onChange).toHaveBeenCalledWith({ hex: EXTRA_COLOR.hex, alpha: 100 });

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('button', { name: /^custom/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: EXTRA_COLOR.hex })).toBeNull();
  });
});
