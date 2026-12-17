import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import WordTagInput from '../WordTagInput';

function setup(over: Partial<ComponentProps<typeof WordTagInput>> = {}) {
  const props = {
    words: ['CAT', 'DOG'],
    draft: 'x',
    error: null,
    hint: 'a hint',
    placeholder: 'Add word',
    ariaLabel: 'Add word',
    onDraftChange: vi.fn(),
    onCommit: vi.fn(),
    onRemove: vi.fn(),
    onKeyDown: vi.fn(),
    onPaste: vi.fn(),
    onComposition: vi.fn(),
    ...over,
  };
  render(<WordTagInput {...props} />);
  return props;
}

describe('WordTagInput', () => {
  it('renders chips, hint and wires handlers', () => {
    const p = setup();
    expect(screen.getByText('CAT')).toBeTruthy();
    expect(screen.getByText('a hint')).toBeTruthy();
    const input = screen.getByLabelText('Add word');
    fireEvent.change(input, { target: { value: 'xy' } });
    expect(p.onDraftChange).toHaveBeenCalledWith('xy');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(p.onKeyDown).toHaveBeenCalled();
    fireEvent.compositionStart(input);
    fireEvent.compositionEnd(input);
    expect(p.onComposition).toHaveBeenCalledTimes(2);
    fireEvent.blur(input);
    expect(p.onCommit).toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('Remove DOG'));
    expect(p.onRemove).toHaveBeenCalledWith(1);
  });

  it('renders no hint line when there is no hint', () => {
    const { container } = render(
      <WordTagInput
        words={[]}
        draft=''
        error={null}
        hint={null}
        placeholder=''
        ariaLabel='Add word'
        onDraftChange={vi.fn()}
        onCommit={vi.fn()}
        onRemove={vi.fn()}
        onKeyDown={vi.fn()}
        onPaste={vi.fn()}
        onComposition={vi.fn()}
      />,
    );
    expect(container.querySelector('p')).toBeNull();
  });

  it('shows the error instead of the hint', () => {
    setup({ error: 'bad' });
    expect(screen.getByText('bad')).toBeTruthy();
    expect(screen.queryByText('a hint')).toBeNull();
  });
});

describe('WordTagInput a11y', () => {
  it('ties the hint to the input and announces an error', () => {
    setup();
    const input = screen.getByRole('textbox', { name: 'Add word' });
    const hint = screen.getByText('a hint');
    expect(input.getAttribute('aria-describedby')).toBe(hint.id);
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });

  it('marks the input invalid and describes it by the alert', () => {
    setup({ error: 'Bad word' });
    const input = screen.getByRole('textbox', { name: 'Add word' });
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('Bad word');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(alert.id);
  });
});
