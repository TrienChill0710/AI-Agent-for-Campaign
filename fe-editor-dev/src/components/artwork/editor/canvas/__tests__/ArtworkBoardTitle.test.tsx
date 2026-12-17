import { fireEvent, render, screen } from '@testing-library/react';
import type React from 'react';
import { describe, expect, it, vi } from 'vitest';
import ArtworkBoardTitle, {
  getBoardTitleScreenGap,
} from '@/components/artwork/editor/canvas/ArtworkBoardTitle';

type Props = React.ComponentProps<typeof ArtworkBoardTitle>;

function renderTitle(overrides: Partial<Props> = {}) {
  const handlers = { onStartEdit: vi.fn(), onCommit: vi.fn(), onCancel: vi.fn() };
  const canvas = { onClick: vi.fn(), onDoubleClick: vi.fn(), onPointerDown: vi.fn() };
  const props: Props = {
    title: 'Layout #1',
    isActive: false,
    isEditing: false,
    maxWidth: 300,
    zoom: 1,
    ...handlers,
    ...overrides,
  };
  render(
    <div {...canvas}>
      <ArtworkBoardTitle {...props} />
    </div>,
  );
  return { ...handlers, canvas };
}

const input = () => screen.getByRole('textbox') as HTMLInputElement;

describe('getBoardTitleScreenGap', () => {
  it('uses a tighter gap when zoomed out', () => {
    expect(getBoardTitleScreenGap(0.5)).toBe(22);
    expect(getBoardTitleScreenGap(1)).toBe(28);
    expect(getBoardTitleScreenGap(2)).toBe(28);
  });
});

describe('ArtworkBoardTitle', () => {
  it('shows the default state in medium weight with the hover highlight', () => {
    renderTitle();
    const title = screen.getByText('Layout #1');

    expect(title.className).toContain('font-medium');
    expect(title.className).toContain('text-(--content-neutral-medium)');
    expect(title.className).toContain('hover:text-(--content-on-subtle-action-info)');
    expect(title.className).not.toContain('hover:font-bold');
    expect(title.className).toContain('truncate');
  });

  it('shows the selected state in bold info colour', () => {
    renderTitle({ isActive: true });
    const title = screen.getByText('Layout #1');

    expect(title.className).toContain('font-bold');
    expect(title.className).toContain('text-(--content-on-subtle-action-info)');
    expect(title.className).not.toContain('font-medium');
  });

  it('keeps a constant on-screen gap above the board at any zoom', () => {
    renderTitle({ zoom: 0.5, cursor: 'grab' });

    expect(screen.getByText('Layout #1')).toHaveStyle({
      left: '64px',
      top: '20px',
      marginLeft: '-2px',
      maxWidth: '300px',
      transform: 'scale(2)',
      cursor: 'grab',
    });
  });

  it('starts editing on double click without reaching the canvas', () => {
    const { onStartEdit, canvas } = renderTitle();

    fireEvent.doubleClick(screen.getByText('Layout #1'));

    expect(onStartEdit).toHaveBeenCalledTimes(1);
    expect(canvas.onDoubleClick).not.toHaveBeenCalled();
  });

  it('forwards click and pointer handlers in the read state', () => {
    const onClick = vi.fn();
    const onPointerDown = vi.fn();
    renderTitle({ onClick, onPointerDown });
    const title = screen.getByText('Layout #1');

    fireEvent.pointerDown(title);
    fireEvent.click(title);

    expect(onPointerDown).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('edits with the current name and sizes the underline to it', () => {
    renderTitle({ isEditing: true });

    expect(input()).toHaveValue('Layout #1');
    expect(input()).toHaveAttribute('size', '1');
    const wrapper = input().parentElement as HTMLElement;
    expect(wrapper.className).toContain('inline-grid');
    expect(wrapper.className).toContain('border-dashed');
    expect(wrapper.className).toContain('bg-(--base-info-50)');
    expect(wrapper.querySelector('span[aria-hidden="true"]')).toHaveTextContent('Layout #1');
  });

  it('sizes the underline to the draft as it changes', () => {
    renderTitle({ isEditing: true });

    fireEvent.change(input(), { target: { value: 'Front' } });

    const wrapper = input().parentElement as HTMLElement;
    expect(wrapper.querySelector('span[aria-hidden="true"]')).toHaveTextContent('Front');
  });

  it('falls back to the name as placeholder when the draft is empty', () => {
    renderTitle({ isEditing: true });

    fireEvent.change(input(), { target: { value: '' } });

    const wrapper = input().parentElement as HTMLElement;
    expect(input()).toHaveAttribute('placeholder', 'Layout #1');
    expect(wrapper.className).not.toContain('bg-(--base-info-50)');
    expect(wrapper.querySelector('span[aria-hidden="true"]')).toHaveTextContent('Layout #1');
  });

  it('commits the trimmed name on Enter', () => {
    const { onCommit, onCancel } = renderTitle({ isEditing: true });

    fireEvent.change(input(), { target: { value: '  Front  ' } });
    fireEvent.keyDown(input(), { key: 'Enter' });

    expect(onCommit).toHaveBeenCalledWith('Front');
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('commits on blur', () => {
    const { onCommit } = renderTitle({ isEditing: true });

    fireEvent.change(input(), { target: { value: 'Back' } });
    fireEvent.blur(input());

    expect(onCommit).toHaveBeenCalledWith('Back');
  });

  it('strips angle brackets from the name', () => {
    const { onCommit } = renderTitle({ isEditing: true });

    fireEvent.change(input(), { target: { value: '<b>Front</b>' } });
    expect(input()).toHaveValue('bFront/b');

    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(onCommit).toHaveBeenCalledWith('bFront/b');
  });

  it('cancels instead of committing an empty or unchanged name', () => {
    const { onCommit, onCancel } = renderTitle({ isEditing: true });

    fireEvent.keyDown(input(), { key: 'Enter' });
    fireEvent.change(input(), { target: { value: '   ' } });
    fireEvent.keyDown(input(), { key: 'Enter' });

    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('cancels on Escape', () => {
    const { onCommit, onCancel } = renderTitle({ isEditing: true });

    fireEvent.change(input(), { target: { value: 'Front' } });
    fireEvent.keyDown(input(), { key: 'Escape' });

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('keeps clicks inside the edit field away from the canvas', () => {
    const { canvas } = renderTitle({ isEditing: true });

    fireEvent.pointerDown(input());
    fireEvent.click(input());

    expect(canvas.onPointerDown).not.toHaveBeenCalled();
    expect(canvas.onClick).not.toHaveBeenCalled();
  });
});
