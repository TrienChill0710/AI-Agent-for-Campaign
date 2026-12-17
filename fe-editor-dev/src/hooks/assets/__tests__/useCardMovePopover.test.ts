import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useCardMovePopover } from '@/hooks/assets/useCardMovePopover';

describe('useCardMovePopover', () => {
  it('opens with no target picked', () => {
    const { result } = renderHook(() => useCardMovePopover(vi.fn()));

    act(() => result.current.open());

    expect(result.current.isOpen).toBe(true);
    expect(result.current.modalProps.selectedId).toBeNull();
  });

  it('stays open with its pick when the move fails', async () => {
    const onMove = vi.fn(async () => false);
    const { result } = renderHook(() => useCardMovePopover(onMove));

    act(() => result.current.open());
    act(() => result.current.modalProps.onSelect(7));
    await act(() => result.current.modalProps.onConfirm?.());

    expect(onMove).toHaveBeenCalledWith(7);
    expect(result.current.isOpen).toBe(true);
    expect(result.current.modalProps.selectedId).toBe(7);
  });

  it('closes and forgets the pick once the move lands', async () => {
    const { result } = renderHook(() => useCardMovePopover(async () => true));

    act(() => result.current.open());
    act(() => result.current.modalProps.onSelect(7));
    await act(() => result.current.modalProps.onConfirm?.());

    expect(result.current.isOpen).toBe(false);
    expect(result.current.modalProps.selectedId).toBeNull();
  });

  it('does not move before a target is picked', async () => {
    const onMove = vi.fn(async () => true);
    const { result } = renderHook(() => useCardMovePopover(onMove));

    act(() => result.current.open());
    await act(() => result.current.modalProps.onConfirm?.());

    expect(onMove).not.toHaveBeenCalled();
  });

  it('forgets the pick when closed', () => {
    const { result } = renderHook(() => useCardMovePopover(vi.fn()));

    act(() => result.current.open());
    act(() => result.current.modalProps.onSelect(7));
    act(() => result.current.modalProps.onClose());

    expect(result.current.isOpen).toBe(false);
    expect(result.current.modalProps.selectedId).toBeNull();
  });

  it('offers no confirm when the card cannot move', () => {
    const { result } = renderHook(() => useCardMovePopover());

    expect(result.current.modalProps.onConfirm).toBeUndefined();
  });
});
