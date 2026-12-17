import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  QrCornerDotStyle,
  QrDotStyle,
} from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import QrcodeStyleSection from '../ui/panel/QrcodeStyleSection';
import { useRecentChoices } from '@/hooks/editor/useRecentChoices';
import { QR_CORNER_DOT_OPTIONS, QR_DOT_OPTIONS } from '../ui/panel/qrcodeStyleOptions';

// Positioning is the popover's concern; render its content inline.
vi.mock('@/components/editor/panels/PanelPopover', () => ({
  PanelPopover: ({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) =>
    isOpen ? <div>{children}</div> : null,
}));

const isString = (item: unknown): item is string => typeof item === 'string';
const identity = (value: string) => value;

const style = <T extends string>(type: T) => ({ type, color: '#000000', opacity: 100 });

function renderPicker(onChange = vi.fn(), onOpenChange = vi.fn()) {
  render(
    <QrcodeStyleSection
      title='Dot'
      pickerTitle='Choose dot'
      allTitle='All dot'
      group='dots'
      storageKey='makeit_recent_qrcode_dots'
      isPickerOpen
      onPickerOpenChange={onOpenChange}
      options={QR_DOT_OPTIONS}
      value={style(QrDotStyle.SQUARE)}
      onChange={onChange}
    />,
  );
  return { onChange, onOpenChange };
}

beforeEach(() => localStorage.clear());

describe('QrcodeStyleSection picker', () => {
  it('lists every style under "All", with the current one pressed', () => {
    renderPicker();
    const dialog = screen.getByRole('dialog', { name: 'Choose dot' });
    expect(within(dialog).getByText('All dot')).toBeTruthy();
    for (const option of QR_DOT_OPTIONS) {
      expect(within(dialog).getByRole('button', { name: option.label })).toBeTruthy();
    }
    expect(
      within(dialog).getByRole('button', { name: 'Classic' }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(within(dialog).getByText('Styles you choose appear here.')).toBeTruthy();
  });

  it('applies a style, remembers it and stays open until closed with ×', () => {
    const { onChange, onOpenChange } = renderPicker();
    fireEvent.click(screen.getByRole('button', { name: 'Organic' }));
    expect(onChange).toHaveBeenCalledWith({ type: QrDotStyle.CLASSY_ROUNDED });
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(JSON.parse(localStorage.getItem('makeit_recent_qrcode_dots') ?? '[]')).toEqual([
      QrDotStyle.CLASSY_ROUNDED,
    ]);
  });

  it('drops remembered styles that are not in its options', () => {
    localStorage.setItem('makeit_recent_qrcode_dots', JSON.stringify(['gone', QrDotStyle.DOT]));
    renderPicker();
    fireEvent.click(screen.getByRole('button', { name: 'View all' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Recently used')).toBeTruthy();
    expect(within(dialog).getAllByRole('button', { name: 'Dots' })).toHaveLength(1);
  });

  it('draws a tile for every corner style', () => {
    render(
      <QrcodeStyleSection
        title='Corner dot'
        pickerTitle='Choose corner'
        allTitle='All corner'
        group='innerCorner'
        storageKey='makeit_recent_qrcode_innerCorner'
        isPickerOpen
        onPickerOpenChange={vi.fn()}
        options={QR_CORNER_DOT_OPTIONS}
        value={style(QrCornerDotStyle.STAR)}
        onChange={vi.fn()}
      />,
    );
    for (const option of QR_CORNER_DOT_OPTIONS) {
      const path = screen.getByRole('button', { name: option.label }).querySelector('path');
      expect(path?.getAttribute('d')).toBeTruthy();
    }
  });
});

describe('useRecentChoices', () => {
  it('keeps choices newest first, deduped, capped at 12 and per storage key', () => {
    const { result } = renderHook(() => useRecentChoices('k1', isString, identity));
    act(() => {
      for (let i = 0; i < 14; i += 1) result.current.push(`s${i}`);
      result.current.push('s5');
    });
    expect(result.current.recent[0]).toBe('s5');
    expect(result.current.recent).toHaveLength(12);
    expect(new Set(result.current.recent).size).toBe(12);

    const other = renderHook(() => useRecentChoices('k2', isString, identity));
    expect(other.result.current.recent).toEqual([]);
  });
});
