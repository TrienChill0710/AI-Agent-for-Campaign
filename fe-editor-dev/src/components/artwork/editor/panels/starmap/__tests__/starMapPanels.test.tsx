import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render as renderUI, screen } from '@testing-library/react';
import type React from 'react';
import { describe, expect, it, vi } from 'vitest';
import StarMapColorField from '../StarMapColorField';
import StarMapSliderField from '../StarMapSliderField';

const render = (ui: React.ReactElement) =>
  renderUI(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

const GRADIENT = {
  start: { color: '#FF0000', opacity: 100 },
  end: { color: '#0000FF', opacity: 100 },
};

describe('StarMapColorField', () => {
  const fill = (mode: 'solid' | 'gradient') => ({
    mode,
    gradient: GRADIENT,
    onModeChange: vi.fn(),
    onGradientChange: vi.fn(),
  });

  it('shows the hex of a solid fill', () => {
    render(
      <StarMapColorField label='Stars' hex='#ff0011' fill={fill('solid')} onChange={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Stars color' }).textContent).toContain('FF0011');
  });

  it('shows Gradient for a gradient fill', () => {
    render(
      <StarMapColorField label='Stars' hex='#ff0011' fill={fill('gradient')} onChange={vi.fn()} />,
    );
    const field = screen.getByRole('button', { name: 'Stars color' });
    expect(field.textContent).toContain('Gradient');
    expect(field.textContent).not.toContain('FF0011');
  });
});

describe('StarMapSliderField', () => {
  it('applies one change per step, and a typed value on Enter', () => {
    const onChange = vi.fn();
    render(<StarMapSliderField label='Complexity' value={30} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Complexity' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(31);

    const input = screen.getByRole('textbox', { name: 'Complexity value' });
    fireEvent.change(input, { target: { value: '150' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(100);
  });
});
