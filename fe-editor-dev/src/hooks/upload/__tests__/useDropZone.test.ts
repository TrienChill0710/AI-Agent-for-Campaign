import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useDropZone } from '@/hooks/upload/useDropZone';

const dragEvent = (type: string, currentTarget: HTMLElement, relatedTarget: EventTarget | null) =>
  ({
    type,
    currentTarget,
    relatedTarget,
    preventDefault: () => {},
    stopPropagation: () => {},
  }) as unknown as React.DragEvent;

describe('useDropZone', () => {
  it('keeps dragActive when dragleave moves into a child of the drop target', () => {
    const container = document.createElement('div');
    const child = document.createElement('div');
    container.appendChild(child);
    const { result } = renderHook(() => useDropZone(() => {}));

    act(() => result.current.handleDrag(dragEvent('dragenter', container, null)));
    expect(result.current.dragActive).toBe(true);

    act(() => result.current.handleDrag(dragEvent('dragleave', container, child)));
    expect(result.current.dragActive).toBe(true);
  });

  it('clears dragActive when dragleave exits the drop target', () => {
    const container = document.createElement('div');
    const outside = document.createElement('div');
    const { result } = renderHook(() => useDropZone(() => {}));

    act(() => result.current.handleDrag(dragEvent('dragenter', container, null)));
    act(() => result.current.handleDrag(dragEvent('dragleave', container, outside)));
    expect(result.current.dragActive).toBe(false);

    act(() => result.current.handleDrag(dragEvent('dragenter', container, null)));
    act(() => result.current.handleDrag(dragEvent('dragleave', container, null)));
    expect(result.current.dragActive).toBe(false);
  });
});
