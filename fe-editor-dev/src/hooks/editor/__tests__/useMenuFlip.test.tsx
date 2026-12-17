import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMenuFlip } from '@/hooks/editor/useMenuFlip';

function rectFor(over: Partial<DOMRect> = {}): DOMRect {
  return {
    x: 0,
    y: 0,
    width: 260,
    height: 260,
    top: 0,
    bottom: 260,
    left: 0,
    right: 260,
    toJSON: () => ({}),
    ...over,
  } as DOMRect;
}

function Harness({ open }: { open: boolean }) {
  const { menuRef, rect, flipVertical, flipHorizontal } = useMenuFlip(open);
  return (
    <div
      ref={menuRef}
      data-testid='menu'
      data-state={`${flipVertical}-${flipHorizontal}-${rect.width}-${rect.height}`}
    />
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('useMenuFlip — flip theo hướng nào đủ chỗ, không nhảy lên xuống', () => {
  it('không đo khi menu đóng — flags false, rect = 0', () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect');
    render(<Harness open={false} />);

    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByTestId('menu').dataset.state).toBe('false-false-0-0');
  });

  it('lật lên khi tràn đáy và hướng trên đủ chỗ; lật trái khi tràn phải', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      rectFor({ top: 380, bottom: 580, height: 200 }),
    );
    // Viewport nhỏ (550x700) — menu 200px cao tràn đáy nhưng hướng lật vừa vặn.
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 550 });
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 700 });

    render(<Harness open />);

    expect(screen.getByTestId('menu').dataset.state).toBe('true-false-260-200');
  });

  it('lật realtime khi pan: hướng mới đủ chỗ thì lật, hết chỗ thì thả về', () => {
    vi.useFakeTimers();
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect');

    spy.mockReturnValue(rectFor({ top: 100, bottom: 360 }));
    render(<Harness open />);
    // Lúc mở chưa tràn → chưa lật.
    expect(screen.getByTestId('menu').dataset.state).toBe('false-false-260-260');

    // Pan xuống sát đáy (tràn đáy nhưng hướng trên còn chỗ) → lật lên ngay frame sau.
    spy.mockReturnValue(rectFor({ top: 520, bottom: 780 }));
    act(() => {
      vi.advanceTimersByTime(32);
    });
    expect(screen.getByTestId('menu').dataset.state).toBe('true-false-260-260');

    // Đang lật mà tràn đỉnh + hướng dưới đã đủ chỗ → thả xuống.
    spy.mockReturnValue(rectFor({ top: -100, bottom: 160 }));
    act(() => {
      vi.advanceTimersByTime(32);
    });
    expect(screen.getByTestId('menu').dataset.state).toBe('false-false-260-260');
  });

  it('menu quá cao so với viewport → đứng yên một hướng, không nhảy lên xuống dù đo liên tục', () => {
    vi.useFakeTimers();
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect');

    spy.mockReturnValue(rectFor({ height: 500, top: 100, bottom: 600 }));
    render(<Harness open />);
    expect(screen.getByTestId('menu').dataset.state).toBe('false-false-260-500');

    // Vào vùng "cả 2 hướng đều không đủ chỗ" (menu 500px > nửa viewport 768px):
    // tràn đáy nhưng hướng lật cũng không đủ chỗ → giữ nguyên dưới, nhiều frame liên tiếp.
    spy.mockReturnValue(rectFor({ height: 500, top: 350, bottom: 850 }));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByTestId('menu').dataset.state).toBe('false-false-260-500');
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByTestId('menu').dataset.state).toBe('false-false-260-500');

    // Ngược lại: menu đang trỏ lên trong cùng vùng này → giữ hướng lên, không nhảy xuống.
    spy.mockReturnValue(rectFor({ height: 500, top: 580, bottom: 1080 }));
    act(() => {
      vi.advanceTimersByTime(32);
    });
    expect(screen.getByTestId('menu').dataset.state).toBe('true-false-260-500');

    spy.mockReturnValue(rectFor({ height: 500, top: 250, bottom: 750 }));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByTestId('menu').dataset.state).toBe('true-false-260-500');
  });
});
