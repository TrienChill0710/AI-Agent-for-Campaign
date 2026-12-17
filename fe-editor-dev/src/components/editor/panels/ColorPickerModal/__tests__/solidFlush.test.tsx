import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

// react-colorful không thể lái drag trong jsdom (getBoundingClientRect trả 0) —
// stub RgbaColorPicker bằng nút bấm phát onChange, để test logic throttle/flush
// của modal qua đúng đường dùng thật (ColorArea → handleRgbaChange).
// Lưu ý: rgbaToHex trả hex chữ THƯỜNG (#ff0000) — mọi assertion phải theo đó.
const { nextSolidRgba } = vi.hoisted(() => ({
  nextSolidRgba: { r: 18, g: 52, b: 86, a: 1 }, // #123456, opacity 100
}));

vi.mock('react-colorful', () => ({
  RgbaColorPicker: (props: {
    color: { r: number; g: number; b: number; a: number };
    onChange: (color: { r: number; g: number; b: number; a: number }) => void;
  }) => (
    <button
      type='button'
      data-testid='rgba-picker'
      onClick={() => props.onChange({ ...nextSolidRgba })}
    />
  ),
}));

const pressPicker = () => {
  fireEvent.pointerDown(screen.getByTestId('rgba-picker'));
  fireEvent.click(screen.getByTestId('rgba-picker'));
};

function renderSolidModal() {
  const onColorChange = vi.fn();
  const onOpacityChange = vi.fn();
  const view = render(
    <ColorPickerModal
      color='#123456'
      opacity={100}
      onColorChange={onColorChange}
      onOpacityChange={onOpacityChange}
      onClose={vi.fn()}
    />,
  );
  return { view, onColorChange, onOpacityChange };
}

beforeEach(() => {
  recordedColors.length = 0;
  // Mỗi test tự đặt lại "vị trí kéo" để không phụ thuộc test trước.
  nextSolidRgba.r = 18;
  nextSolidRgba.g = 52;
  nextSolidRgba.b = 86;
  nextSolidRgba.a = 1;
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ColorPickerModal solid — flush chỉ emit kênh thay đổi (parity với gradient)', () => {
  it('drag color area với alpha không đổi → flush chỉ gọi onColorChange', () => {
    const { onColorChange, onOpacityChange } = renderSolidModal();

    // Kéo color area: chỉ rgb đổi (#123456 → #ff0000), alpha giữ nguyên 1.
    nextSolidRgba.r = 255;
    nextSolidRgba.g = 0;
    nextSolidRgba.b = 0;
    pressPicker();

    vi.advanceTimersByTime(80); // throttle fire

    expect(onColorChange).toHaveBeenCalledTimes(1);
    expect(onColorChange).toHaveBeenCalledWith('#ff0000');
    expect(onOpacityChange).not.toHaveBeenCalled();
  });

  it('kéo về đúng giá trị store đang giữ → không ghi write trùng', () => {
    const { view, onColorChange, onOpacityChange } = renderSolidModal();

    nextSolidRgba.r = 255;
    nextSolidRgba.g = 0;
    nextSolidRgba.b = 0;
    pressPicker();
    vi.advanceTimersByTime(80);
    expect(onColorChange).toHaveBeenCalledTimes(1);

    // Parent đã commit → re-render với màu mới (store giữ #ff0000).
    view.rerender(
      <ColorPickerModal
        color='#ff0000'
        opacity={100}
        onColorChange={onColorChange}
        onOpacityChange={onOpacityChange}
        onClose={vi.fn()}
      />,
    );

    // Kéo quay vòng về trúng vùng #ff0000 → pending trùng store → không emit.
    pressPicker();
    vi.advanceTimersByTime(80);

    expect(onColorChange).toHaveBeenCalledTimes(1);
    expect(onOpacityChange).not.toHaveBeenCalled();
  });

  it('drag alpha slider (rgb không đổi) → flush chỉ gọi onOpacityChange', () => {
    const { onColorChange, onOpacityChange } = renderSolidModal();

    // rgb giữ nguyên #123456 như prop, chỉ alpha đổi 1 → 0.5 (50%).
    nextSolidRgba.a = 0.5;
    pressPicker();

    vi.advanceTimersByTime(80);

    expect(onOpacityChange).toHaveBeenCalledTimes(1);
    expect(onOpacityChange).toHaveBeenCalledWith(50);
    expect(onColorChange).not.toHaveBeenCalled();
  });

  it('nhấc tay còn pending (chưa kịp flush) → flush nốt và ghi recent color', () => {
    const { onColorChange } = renderSolidModal();

    // Bắt đầu drag (pointerdown vào ColorArea) rồi đổi màu, chưa tới 80ms.
    nextSolidRgba.r = 255;
    nextSolidRgba.g = 0;
    nextSolidRgba.b = 0;
    fireEvent.pointerDown(screen.getByTestId('rgba-picker'));
    pressPicker();
    expect(onColorChange).not.toHaveBeenCalled(); // chưa tới throttle

    fireEvent.pointerUp(window);

    expect(onColorChange).toHaveBeenCalledTimes(1);
    expect(onColorChange).toHaveBeenCalledWith('#ff0000');
    const stored = recordedColors;
    expect(stored).toContain('#FF0000');
  });
});
