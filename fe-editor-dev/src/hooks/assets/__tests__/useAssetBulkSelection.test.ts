import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useAssetBulkSelection } from '@/hooks/assets/useAssetBulkSelection';

describe('useAssetBulkSelection', () => {
  it('enters selection mode with the first pick and leaves it with the last', () => {
    const { result } = renderHook(() => useAssetBulkSelection());

    act(() => result.current.toggle(1, true));
    expect(result.current.isSelectionMode).toBe(true);
    expect(result.current.isSelected(1)).toBe(true);

    act(() => result.current.toggle(1, false));
    expect(result.current.isSelectionMode).toBe(false);
  });

  it('hands each card its own selection state', () => {
    const { result } = renderHook(() => useAssetBulkSelection());

    act(() => result.current.cardSelection(4).onCheckedChange(true));

    expect(result.current.cardSelection(4)).toMatchObject({
      isChecked: true,
      isSelectionMode: true,
    });
    expect(result.current.cardSelection(5).isChecked).toBe(false);
  });

  it('forgets the picked target whenever the move panel toggles', () => {
    const { result } = renderHook(() => useAssetBulkSelection());

    act(() => result.current.bulkMove.toggle());
    act(() => result.current.bulkMove.setTargetId(9));
    act(() => result.current.bulkMove.toggle());

    expect(result.current.bulkMove.isOpen).toBe(false);
    expect(result.current.bulkMove.targetId).toBeNull();
  });

  it('exits by clearing the picks and closing the move panel', () => {
    const { result } = renderHook(() => useAssetBulkSelection());

    act(() => result.current.toggle(1, true));
    act(() => result.current.bulkMove.toggle());
    act(() => result.current.bulkMove.setTargetId(9));
    act(() => result.current.exit());

    expect(result.current.selectedIds).toEqual([]);
    expect(result.current.bulkMove.isOpen).toBe(false);
    expect(result.current.bulkMove.targetId).toBeNull();
  });

  it('works with string ids too, for callers whose items key by string', () => {
    const { result } = renderHook(() => useAssetBulkSelection<string>());

    act(() => result.current.toggle('7', true));
    expect(result.current.isSelected('7')).toBe(true);
    expect(result.current.selectedIds).toEqual(['7']);

    act(() => result.current.cardSelection('7').onCheckedChange(false));
    expect(result.current.isSelected('7')).toBe(false);
  });

  it('shift-picks every card between the last pick and this one', () => {
    const { result } = renderHook(() => useAssetBulkSelection());
    const order = [1, 2, 3, 4];

    act(() => result.current.cardSelection(1, order).onCheckedChange(true));
    act(() => result.current.cardSelection(3, order).onCheckedChange(true, true));

    expect(result.current.selectedIds).toEqual([1, 2, 3]);
  });

  it('shift-picks upward from the last pick', () => {
    const { result } = renderHook(() => useAssetBulkSelection());
    const order = [1, 2, 3, 4];

    act(() => result.current.cardSelection(4, order).onCheckedChange(true));
    act(() => result.current.cardSelection(2, order).onCheckedChange(true, true));

    expect([...result.current.selectedIds].sort()).toEqual([2, 3, 4]);
  });

  it('shift-unpicks the whole range when the clicked card was picked', () => {
    const { result } = renderHook(() => useAssetBulkSelection());
    const order = [1, 2, 3, 4];

    act(() => result.current.cardSelection(1, order).onCheckedChange(true));
    act(() => result.current.cardSelection(4, order).onCheckedChange(true, true));
    act(() => result.current.cardSelection(1, order).onCheckedChange(true));
    act(() => result.current.cardSelection(3, order).onCheckedChange(false, true));

    expect(result.current.selectedIds).toEqual([4]);
  });

  it('picks only the clicked card when there is no last pick to range from', () => {
    const { result } = renderHook(() => useAssetBulkSelection());
    const order = [1, 2, 3];

    act(() => result.current.cardSelection(3, order).onCheckedChange(true, true));
    expect(result.current.selectedIds).toEqual([3]);

    act(() => result.current.exit());
    act(() => result.current.cardSelection(2, order).onCheckedChange(true, true));
    expect(result.current.selectedIds).toEqual([2]);
  });
});
