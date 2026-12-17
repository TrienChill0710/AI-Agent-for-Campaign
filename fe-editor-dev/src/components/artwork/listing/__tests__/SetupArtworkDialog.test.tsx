import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SetupArtworkDialog from '@/components/artwork/listing/SetupArtworkDialog';
import type { ArtworkSetupUnit } from '@makeit-pod/core/shared/geometry/units';
import type { SetupOption } from '@/types/artwork.types';

const OPTIONS: SetupOption[] = [
  { id: 'a', name: 'Option A', widthPx: 100, heightPx: 100, resolution: 300 },
  { id: 'b', name: 'Option B', widthPx: 200, heightPx: 200, resolution: 300 },
];

function renderDialog(selectedOptionId: string | null = null, unit: ArtworkSetupUnit = 'px') {
  const onOptionChange = vi.fn();
  render(
    <SetupArtworkDialog
      isOpen
      setupOptions={OPTIONS}
      selectedOptionId={selectedOptionId}
      widthValue='100'
      heightValue='100'
      resolution='300'
      unit={unit}
      isAspectRatioLocked
      onOpenChange={vi.fn()}
      onOptionChange={onOptionChange}
      onWidthChange={vi.fn()}
      onHeightChange={vi.fn()}
      onResolutionChange={vi.fn()}
      onUnitChange={vi.fn()}
      onAspectRatioLockedChange={vi.fn()}
      onSubmit={vi.fn()}
    />,
  );
  return { onOptionChange };
}

describe('SetupArtworkDialog — size option aria-pressed (V9)', () => {
  it('marks no option pressed when none is selected', () => {
    renderDialog(null);

    expect(screen.getByRole('button', { name: /Option A/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: /Option B/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('marks the selected option pressed and the others not', () => {
    renderDialog('a');

    expect(screen.getByRole('button', { name: /Option A/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: /Option B/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('calls onOptionChange when a size option is clicked', async () => {
    const { onOptionChange } = renderDialog(null);

    await userEvent.click(screen.getByRole('button', { name: /Option B/ }));

    expect(onOptionChange).toHaveBeenCalledWith('b');
  });
});

describe('SetupArtworkDialog — Resolution field (spec 3.3.1 §3.1)', () => {
  it.each<ArtworkSetupUnit>([
    'px',
    'inch',
    'cm',
    'mm',
  ])('shows Resolution (dpi) for unit %s', (unit) => {
    renderDialog(null, unit);

    expect(screen.getByText('Resolution (dpi)')).toBeInTheDocument();
    expect(screen.getByLabelText('Artwork resolution')).toBeInTheDocument();
  });

  it('keeps a cleared DPI empty on blur instead of refilling the default', () => {
    const onResolutionChange = vi.fn();
    render(
      <SetupArtworkDialog
        isOpen
        setupOptions={OPTIONS}
        selectedOptionId={null}
        widthValue='100'
        heightValue='100'
        resolution=''
        unit='px'
        isAspectRatioLocked
        onOpenChange={vi.fn()}
        onOptionChange={vi.fn()}
        onWidthChange={vi.fn()}
        onHeightChange={vi.fn()}
        onResolutionChange={onResolutionChange}
        onUnitChange={vi.fn()}
        onAspectRatioLockedChange={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const input = screen.getByLabelText('Artwork resolution');
    fireEvent.focus(input);
    fireEvent.blur(input);

    expect(onResolutionChange).not.toHaveBeenCalledWith('300');
    expect((input as HTMLInputElement).value).toBe('');
  });
});
