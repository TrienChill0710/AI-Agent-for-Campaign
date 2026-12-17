import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useHorizontalDragScroll } from '@/hooks/useHorizontalDragScroll';

function Strip({ onItemClick }: { onItemClick: () => void }) {
  const { ref, handlers } = useHorizontalDragScroll<HTMLDivElement>();
  return (
    <div data-testid='strip' ref={ref} {...handlers}>
      <button type='button' onClick={onItemClick}>
        item
      </button>
    </div>
  );
}

const pointer = (overrides: Record<string, unknown> = {}) => ({
  pointerType: 'mouse',
  button: 0,
  pointerId: 1,
  clientX: 100,
  clientY: 10,
  ...overrides,
});

function setup({ overflow = true }: { overflow?: boolean } = {}) {
  const onItemClick = vi.fn();
  render(<Strip onItemClick={onItemClick} />);
  const strip = screen.getByTestId('strip');
  const item = screen.getByRole('button', { name: 'item' });
  let scrollLeft = 0;
  Object.defineProperty(strip, 'scrollWidth', { configurable: true, value: overflow ? 800 : 200 });
  Object.defineProperty(strip, 'clientWidth', { configurable: true, value: 200 });
  Object.defineProperty(strip, 'scrollLeft', {
    configurable: true,
    get: () => scrollLeft,
    set: (value: number) => {
      scrollLeft = value;
    },
  });
  const setPointerCapture = vi.fn();
  const releasePointerCapture = vi.fn();
  const hasPointerCapture = vi.fn(() => true);
  strip.setPointerCapture = setPointerCapture;
  strip.releasePointerCapture = releasePointerCapture;
  strip.hasPointerCapture = hasPointerCapture;
  return {
    strip,
    item,
    onItemClick,
    setPointerCapture,
    releasePointerCapture,
    hasPointerCapture,
    readScroll: () => scrollLeft,
  };
}

describe('useHorizontalDragScroll', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('scrolls horizontally once the pointer moves past the drag threshold', () => {
    const { strip, setPointerCapture, readScroll } = setup();
    strip.scrollLeft = 50;

    fireEvent.pointerDown(strip, pointer({ clientX: 100 }));
    fireEvent.pointerMove(strip, pointer({ clientX: 103 }));
    expect(readScroll()).toBe(50);
    expect(setPointerCapture).not.toHaveBeenCalled();

    fireEvent.pointerMove(strip, pointer({ clientX: 70 }));
    expect(readScroll()).toBe(80);
    expect(setPointerCapture).toHaveBeenCalledWith(1);

    fireEvent.pointerMove(strip, pointer({ clientX: 120 }));
    expect(readScroll()).toBe(30);
  });

  it('suppresses the click that follows a drag', () => {
    const { strip, item, onItemClick, releasePointerCapture } = setup();

    fireEvent.pointerDown(strip, pointer({ clientX: 100 }));
    fireEvent.pointerMove(strip, pointer({ clientX: 60 }));
    fireEvent.pointerUp(strip, pointer({ clientX: 60 }));
    expect(releasePointerCapture).toHaveBeenCalledWith(1);

    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    fireEvent(item, click);
    expect(click.defaultPrevented).toBe(true);
    expect(onItemClick).not.toHaveBeenCalled();

    fireEvent.click(item);
    expect(onItemClick).toHaveBeenCalledTimes(1);
  });

  it('does not suppress the click after a plain press', () => {
    const { strip, item, onItemClick, setPointerCapture } = setup();

    fireEvent.pointerDown(strip, pointer());
    fireEvent.pointerUp(strip, pointer());
    expect(setPointerCapture).not.toHaveBeenCalled();

    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    fireEvent(item, click);
    expect(click.defaultPrevented).toBe(false);
    expect(onItemClick).toHaveBeenCalledTimes(1);
  });

  it('does not suppress the next click after a pointer cancel', () => {
    const { strip, item, onItemClick, releasePointerCapture, readScroll } = setup();

    fireEvent.pointerDown(strip, pointer({ clientX: 100 }));
    fireEvent.pointerMove(strip, pointer({ clientX: 60 }));
    expect(readScroll()).toBe(40);
    fireEvent.pointerCancel(strip, pointer({ clientX: 60 }));
    expect(releasePointerCapture).toHaveBeenCalledWith(1);

    fireEvent.click(item);
    expect(onItemClick).toHaveBeenCalledTimes(1);
  });

  it('ignores non-mouse pointers and secondary buttons', () => {
    const { strip, readScroll } = setup();

    fireEvent.pointerDown(strip, pointer({ pointerType: 'touch' }));
    fireEvent.pointerMove(strip, pointer({ pointerType: 'touch', clientX: 20 }));
    expect(readScroll()).toBe(0);

    fireEvent.pointerDown(strip, pointer({ button: 2 }));
    fireEvent.pointerMove(strip, pointer({ button: 2, clientX: 20 }));
    expect(readScroll()).toBe(0);
  });

  it('does nothing when the strip does not overflow', () => {
    const { strip, readScroll } = setup({ overflow: false });

    fireEvent.pointerDown(strip, pointer());
    fireEvent.pointerMove(strip, pointer({ clientX: 20 }));
    expect(readScroll()).toBe(0);
  });

  it('ignores moves from a different pointer than the one that started the drag', () => {
    const { strip, readScroll } = setup();

    fireEvent.pointerDown(strip, pointer({ pointerId: 1, clientX: 100 }));
    fireEvent.pointerMove(strip, pointer({ pointerId: 2, clientX: 20 }));
    expect(readScroll()).toBe(0);
  });
});
