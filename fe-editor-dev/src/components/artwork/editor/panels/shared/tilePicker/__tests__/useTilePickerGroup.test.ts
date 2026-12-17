import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { enumTileOptions } from '../enumTileOptions';
import { useTilePickerGroup } from '../useTilePickerGroup';

describe('useTilePickerGroup', () => {
  it('keeps one group open, with a per-plugin storage key', () => {
    const { result } = renderHook(() => useTilePickerGroup<'a' | 'b'>('demo', 'L1'));
    expect(result.current('a').storageKey).toBe('makeit_recent_demo_a');
    act(() => result.current('a').onPickerOpenChange(true));
    act(() => result.current('b').onPickerOpenChange(true));
    expect(result.current('a').isPickerOpen).toBe(false);
    expect(result.current('b').isPickerOpen).toBe(true);
    act(() => result.current('b').onPickerOpenChange(false));
    expect(result.current('b').isPickerOpen).toBe(false);
  });

  it('closes on another layer and does not reopen on the way back', () => {
    const { result, rerender } = renderHook(({ id }) => useTilePickerGroup<'a'>('demo', id), {
      initialProps: { id: 'L1' as string | undefined },
    });
    act(() => result.current('a').onPickerOpenChange(true));
    rerender({ id: 'L2' });
    expect(result.current('a').isPickerOpen).toBe(false);
    rerender({ id: 'L1' });
    expect(result.current('a').isPickerOpen).toBe(false);
  });
});

describe('enumTileOptions', () => {
  it('labels values in order, with overrides', () => {
    expect(
      enumTileOptions(['pill-outline', 'random-1'] as const, { 'random-1': 'Random' }),
    ).toEqual([
      { value: 'pill-outline', label: 'Pill outline' },
      { value: 'random-1', label: 'Random' },
    ]);
  });
});
