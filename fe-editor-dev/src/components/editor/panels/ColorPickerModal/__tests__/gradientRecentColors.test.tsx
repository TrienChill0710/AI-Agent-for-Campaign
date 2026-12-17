import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ColorPickerModal } from '@/components/editor/panels/ColorPickerModal';

// The real hook reads and records through the API; an in-memory list stands in for it.
const { recordedColors } = vi.hoisted(() => ({ recordedColors: [] as string[] }));

vi.mock('@/hooks/editor/useRecentColors', () => {
  const addColor = (hex: string) => {
    const normalized = hex.toUpperCase();
    const at = recordedColors.indexOf(normalized);
    if (at >= 0) recordedColors.splice(at, 1);
    recordedColors.unshift(normalized);
  };
  return { useRecentColors: () => ({ colors: recordedColors, addColor }) };
});

function renderGradientModal() {
  const onClose = vi.fn();
  const view = render(
    <ColorPickerModal
      color='#123456'
      opacity={100}
      gradientStart={{ color: '#111111', opacity: 100 }}
      gradientEnd={{ color: '#222222', opacity: 100 }}
      initialMode='gradient'
      onColorChange={vi.fn()}
      onOpacityChange={vi.fn()}
      onGradientChange={vi.fn()}
      onModeChange={vi.fn()}
      onClose={onClose}
      headerTitle='Test colors'
    />,
  );
  return { view, onClose };
}

beforeEach(() => {
  recordedColors.length = 0;
});

describe('ColorPickerModal gradient — Recently used history', () => {
  it('ghi màu start ngay khi commit hex (không cần đóng modal)', () => {
    const { onClose } = renderGradientModal();

    // Đổi màu start (#111111 → #FF0000) qua hex field rồi blur để commit.
    const hexInputs = screen.getAllByRole('textbox');
    fireEvent.change(hexInputs[0], { target: { value: 'FF0000' } });
    fireEvent.blur(hexInputs[0]);

    // Ghi xảy ra ngay tại điểm commit hex — chưa cần đóng modal.
    const stored = recordedColors;
    expect(stored).toContain('#FF0000');

    // Đóng modal không phá thêm gì.
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('mở lại sau khi đóng → strip "Recently used" hiển thị màu gradient đã dùng', () => {
    const { view } = renderGradientModal();

    const hexInputs = screen.getAllByRole('textbox');
    fireEvent.change(hexInputs[0], { target: { value: 'FF0000' } });
    fireEvent.blur(hexInputs[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    view.unmount();

    // Mở lại lần 2 — modal mount mới phải đọc lại lịch sử đã ghi.
    renderGradientModal();

    expect(screen.getByText('Recently used')).toBeTruthy();
    const recentSwatches = screen
      .getAllByRole('button')
      .filter((button) => button.style.backgroundColor !== '');
    // Chỉ màu start đã commit qua hex (#FF0000) — end không được ghi (không đổi).
    expect(recentSwatches.length).toBe(1);
  });

  it('flow artwork: mở tab Solid → chuyển sang Gradient → đóng bằng backdrop → mở lại thấy strip', () => {
    // Giống BackgroundColorMenu: không headerTitle (không nút X), đóng bằng backdrop.
    const first = render(
      <ColorPickerModal
        color='#123456'
        opacity={100}
        onColorChange={vi.fn()}
        onOpacityChange={vi.fn()}
        onGradientChange={vi.fn()}
        onModeChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    // Mặc định tab Solid → chuyển sang Gradient.
    fireEvent.click(screen.getByRole('tab', { name: 'Gradient' }));

    const hexInputs = screen.getAllByRole('textbox');
    fireEvent.change(hexInputs[0], { target: { value: 'FF0000' } });
    fireEvent.blur(hexInputs[0]);

    // Đóng bằng backdrop click (con đường thật khi không có nút X).
    const backdrop = document.querySelector('.fixed.inset-0');
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop as Element);
    first.unmount();

    render(
      <ColorPickerModal
        color='#123456'
        opacity={100}
        onColorChange={vi.fn()}
        onOpacityChange={vi.fn()}
        onGradientChange={vi.fn()}
        onModeChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('Recently used')).toBeTruthy();
    const stored = recordedColors;
    expect(stored).toContain('#FF0000');
  });
});
