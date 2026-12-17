import { act, fireEvent, render, screen } from '@testing-library/react';
import type React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MoonphaseCustomStyle } from '../data/schema';
import { customMoonStyle, findMoonStyle, MoonStyleId } from '../data/styles';
import MoonphaseFailedUploads from '../ui/panel/MoonphaseFailedUploads';
import MoonStylePhasesPopover from '../ui/panel/MoonStylePhasesPopover';
import { useMoonphaseFailedUploads } from '../ui/panel/useMoonphaseUploads';

vi.mock('@/components/editor/panels/PanelPopover', () => ({
  PanelPopover: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('next/image', () => ({
  default: ({ src }: { src: string }) => <span data-src={src} />,
}));

const custom = (count: number): MoonphaseCustomStyle => ({
  id: 'custom-1',
  name: 'My moon',
  images: Array.from({ length: count }, (_, i) => ({
    src: `https://cdn.test/${i}.png`,
    width: 512,
    height: 512,
    name: `phase-${i}.png`,
  })),
});

function renderPopover(style: MoonphaseCustomStyle | null) {
  const handlers = {
    onClose: vi.fn(),
    onRename: vi.fn(),
    onRemove: vi.fn(),
    onMove: vi.fn(),
    onUpload: vi.fn(),
  };
  const moonStyle = style
    ? customMoonStyle(style)
    : findMoonStyle({ customStyles: [] }, MoonStyleId.LIGHT);
  if (!moonStyle) throw new Error('missing style');
  render(
    <MoonStylePhasesPopover
      style={moonStyle}
      custom={style ?? undefined}
      triggerRef={{ current: null }}
      isUploading={false}
      {...handlers}
    />,
  );
  return handlers;
}

describe('MoonStylePhasesPopover', () => {
  it('lists the 8 phase names of a built-in style, read-only', () => {
    renderPopover(null);
    expect(screen.getByText('Light Moon')).toBeTruthy();
    expect(screen.getByText('New Moon')).toBeTruthy();
    expect(screen.getByText('Waning Crescent')).toBeTruthy();
    expect(screen.queryByText('Upload photo')).toBeNull();
    expect(screen.queryByLabelText('Moonphase style name')).toBeNull();
  });

  it('shows the count and the missing upload slots of a custom style', () => {
    renderPopover(custom(6));
    expect(screen.getByText('(6/8)')).toBeTruthy();
    expect(screen.getByText('Upload photo')).toBeTruthy();
    expect(screen.getByText('(0/2)')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(6);
  });

  it('hides the upload block once all 8 phases are there', () => {
    renderPopover(custom(8));
    expect(screen.getByText('(8/8)')).toBeTruthy();
    expect(screen.queryByText('Upload photo')).toBeNull();
  });

  it('removes a phase by index', () => {
    const { onRemove } = renderPopover(custom(3));
    fireEvent.click(screen.getByRole('button', { name: 'Remove phase-1.png' }));
    expect(onRemove).toHaveBeenCalledWith(1);
  });

  it('renames on Enter with a trimmed name, ignores blank names', () => {
    const { onRename } = renderPopover(custom(2));
    const input = screen.getByLabelText('Moonphase style name');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '  Night  ' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);
    expect(onRename).toHaveBeenCalledWith('Night');

    onRename.mockClear();
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.blur(input);
    expect(onRename).not.toHaveBeenCalled();
  });

  it('passes picked files to onUpload', () => {
    const { onUpload } = renderPopover(custom(0));
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['x'], 'moon.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(onUpload).toHaveBeenCalledWith([file]);
  });

  it('closes from the header button', () => {
    const { onClose } = renderPopover(custom(1));
    fireEvent.click(screen.getByRole('button', { name: 'Close moonphase style' }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('MoonphaseFailedUploads', () => {
  afterEach(() => act(() => useMoonphaseFailedUploads.getState().clear()));

  it('renders nothing without failures', () => {
    const { container } = render(<MoonphaseFailedUploads />);
    expect(container.innerHTML).toBe('');
  });

  it('lists failed files and clears on close', () => {
    act(() =>
      useMoonphaseFailedUploads.getState().add([
        { id: 'a', name: 'big.png', reason: 'Too large' },
        { id: 'b', name: 'doc.pdf', reason: 'Unsupported' },
      ]),
    );
    render(<MoonphaseFailedUploads />);
    expect(screen.getByText('Upload failed')).toBeTruthy();
    expect(screen.getByText('big.png')).toBeTruthy();
    expect(screen.getByText('doc.pdf')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close upload failed' }));
    expect(screen.queryByText('Upload failed')).toBeNull();
  });
});
