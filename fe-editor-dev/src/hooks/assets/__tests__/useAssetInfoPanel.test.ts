import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useAssetInfoPanel } from '@/hooks/assets/useAssetInfoPanel';

const items = [
  { id: 1, name: 'Leaves' },
  { id: 2, name: 'Twigs' },
];

describe('useAssetInfoPanel', () => {
  it('opens on an item with its name ready to edit', () => {
    const { result } = renderHook(() => useAssetInfoPanel(items, { onRename: vi.fn() }));

    act(() => result.current.open(items[0]));

    expect(result.current.showDetail).toBe(true);
    expect(result.current.info).toEqual(items[0]);
    expect(result.current.nameProps.name).toBe('Leaves');
    expect(result.current.isActive(1)).toBe(true);
    expect(result.current.isActive(2)).toBe(false);
  });

  it('renames on commit with the trimmed name', () => {
    const onRename = vi.fn();
    const { result } = renderHook(() => useAssetInfoPanel(items, { onRename }));

    act(() => result.current.open(items[0]));
    act(() => result.current.nameProps.onNameChange('  Maple  '));
    act(() => result.current.nameProps.onNameCommit());

    expect(onRename).toHaveBeenCalledWith(1, 'Maple');
  });

  it('keeps a blank or unchanged name from renaming', () => {
    const onRename = vi.fn();
    const { result } = renderHook(() => useAssetInfoPanel(items, { onRename }));

    act(() => result.current.open(items[0]));
    act(() => result.current.nameProps.onNameCommit());
    act(() => result.current.nameProps.onNameChange('   '));
    act(() => result.current.nameProps.onNameCommit());

    expect(onRename).not.toHaveBeenCalled();
  });

  it('closes and forgets what was open', () => {
    const { result } = renderHook(() => useAssetInfoPanel(items, { onRename: vi.fn() }));

    act(() => result.current.open(items[0]));
    act(() => result.current.close());

    expect(result.current.showDetail).toBe(false);
    expect(result.current.info).toBeUndefined();
  });

  it('toggles the panel without picking anything', () => {
    const { result } = renderHook(() => useAssetInfoPanel(items, { onRename: vi.fn() }));

    act(() => result.current.toggle());

    expect(result.current.showDetail).toBe(true);
    expect(result.current.info).toBeUndefined();
  });
});
