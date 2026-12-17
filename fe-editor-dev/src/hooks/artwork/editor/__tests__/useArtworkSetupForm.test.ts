import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useArtworkSetupForm } from '@/hooks/artwork/editor/useArtworkSetupForm';
import type { SetupOption } from '@/types/artwork.types';

const OPTIONS: SetupOption[] = [
  { id: 'a', name: 'Option A', widthPx: 1000, heightPx: 1000, resolution: 300 },
];

function renderForm() {
  return renderHook(() => useArtworkSetupForm({ setupOptions: OPTIONS }));
}

describe('useArtworkSetupForm — resolution validation', () => {
  it('has no resolution error for a valid DPI', () => {
    const { result } = renderForm();

    expect(result.current.resolutionError).toBeNull();
    expect(result.current.canSubmit).toBe(true);
  });

  it('shows an inline error and blocks submit when DPI is cleared', () => {
    const { result } = renderForm();

    act(() => result.current.setResolutionValue(''));

    expect(result.current.resolutionInput).toBe('');
    expect(result.current.resolutionError).toBe('Resolution must be greater than 0');
    expect(result.current.canSubmit).toBe(false);
  });

  it('shows the same error for a DPI of 0', () => {
    const { result } = renderForm();

    act(() => result.current.setResolutionValue('0'));

    expect(result.current.resolutionError).toBe('Resolution must be greater than 0');
    expect(result.current.canSubmit).toBe(false);
  });

  it('shows the range error for a positive DPI outside 150-300', () => {
    const { result } = renderForm();

    act(() => result.current.setResolutionValue('100'));

    expect(result.current.resolutionError).toBe('DPI must be between 150 and 300');
    expect(result.current.canSubmit).toBe(false);
  });
});
