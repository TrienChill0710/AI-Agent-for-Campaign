import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';

describe('LabeledNumberInput — allowEmpty', () => {
  it('calls onClear instead of onChange when the field is emptied and blurred', () => {
    const onChange = vi.fn();
    const onClear = vi.fn();
    render(
      <LabeledNumberInput
        aria-label='Min size'
        value={8}
        min={1}
        allowEmpty
        onChange={onChange}
        onClear={onClear}
      />,
    );
    const input = screen.getByLabelText('Min size');
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue(null);
  });

  it('falls back to min on blur when allowEmpty is off', () => {
    const onChange = vi.fn();
    const onClear = vi.fn();
    render(
      <LabeledNumberInput
        aria-label='Size'
        value={8}
        min={1}
        onChange={onChange}
        onClear={onClear}
      />,
    );
    const input = screen.getByLabelText('Size');
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith(1);
    expect(onClear).not.toHaveBeenCalled();
  });

  it('restores the last value on blur when revertWhenEmpty is set', () => {
    const onChange = vi.fn();
    render(
      <LabeledNumberInput
        aria-label='Width'
        value={8}
        min={1}
        revertWhenEmpty
        onChange={onChange}
      />,
    );
    const input = screen.getByLabelText('Width');
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue(8);
  });

  it('still clamps an out-of-range number on blur when revertWhenEmpty is set', () => {
    const onChange = vi.fn();
    render(
      <LabeledNumberInput
        aria-label='Width'
        value={8}
        min={1}
        integerOnly
        revertWhenEmpty
        onChange={onChange}
      />,
    );
    const input = screen.getByLabelText('Width');
    fireEvent.change(input, { target: { value: '0' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith(1);
    expect(input).toHaveValue('1');
  });

  it('shows the placeholder for a null value', () => {
    render(
      <LabeledNumberInput
        aria-label='Max size'
        value={null}
        placeholder='Auto'
        allowEmpty
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByLabelText('Max size')).toHaveAttribute('placeholder', 'Auto');
  });
});

// A value can come from outside the field's range (e.g. a font size scaled on the canvas).
describe('LabeledNumberInput — a value outside min/max that was not typed', () => {
  function renderAbove(onChange = vi.fn()) {
    render(
      <LabeledNumberInput aria-label='Size' value={1500} min={8} max={1000} onChange={onChange} />,
    );
    return { onChange, input: screen.getByLabelText('Size') };
  }

  it('keeps the value when the field is blurred without typing', () => {
    const { onChange, input } = renderAbove();
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(1500);
    expect(input).toHaveValue(1500);
  });

  it('keeps a fractional value of an integer field, showing it rounded', () => {
    const onChange = vi.fn();
    render(
      <LabeledNumberInput
        aria-label='Size'
        value={1500.6}
        min={8}
        max={1000}
        integerOnly
        onChange={onChange}
      />,
    );
    const input = screen.getByLabelText('Size');
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(1500.6);
    expect(input).toHaveValue('1501');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input).toHaveValue('1501');
  });

  it('pulls a mixed placeholder value into range, as before', () => {
    const onChange = vi.fn();
    render(
      <LabeledNumberInput
        aria-label='W'
        value={0}
        min={1}
        isMixed
        integerOnly
        onChange={onChange}
      />,
    );
    fireEvent.blur(screen.getByLabelText('W'));
    expect(onChange).toHaveBeenLastCalledWith(1);
  });

  it('steps down by one, and does not step further up', () => {
    const { onChange, input } = renderAbove();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith(1499);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(1500);
  });

  it('still caps a typed value at max', () => {
    const { onChange, input } = renderAbove();
    fireEvent.change(input, { target: { value: '2000' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(1000);
  });
});

// SetupArtworkDialog feeds the typed text back in as displayValue and its parsed value, so the
// field's text matches its value after every keystroke; typed values must still be capped.
describe('LabeledNumberInput — text echoed back by the parent', () => {
  function EchoField({ onChange }: { onChange: (value: number) => void }) {
    const [text, setText] = useState('300');
    const parsed = Number(text);
    return (
      <LabeledNumberInput
        aria-label='Resolution'
        value={text === '' || Number.isNaN(parsed) ? null : parsed}
        displayValue={text}
        min={72}
        max={1200}
        commitOnBlur
        onDisplayChange={setText}
        onChange={(value) => {
          onChange(value);
          setText(String(value));
        }}
      />
    );
  }

  it('caps a typed value above max on blur', () => {
    const onChange = vi.fn();
    render(<EchoField onChange={onChange} />);
    const input = screen.getByLabelText('Resolution');
    fireEvent.change(input, { target: { value: '99999' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(1200);
  });

  it('raises a typed value below min on blur', () => {
    const onChange = vi.fn();
    render(<EchoField onChange={onChange} />);
    const input = screen.getByLabelText('Resolution');
    fireEvent.change(input, { target: { value: '5' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(72);
  });

  it('caps an arrow step from a typed value above max', () => {
    const onChange = vi.fn();
    render(<EchoField onChange={onChange} />);
    const input = screen.getByLabelText('Resolution');
    fireEvent.change(input, { target: { value: '99999' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith(1200);
  });
});

describe('LabeledNumberInput — commitOnBlur', () => {
  function renderInput(onChange: ReturnType<typeof vi.fn>, value = 10) {
    render(
      <LabeledNumberInput aria-label='Spacing' value={value} commitOnBlur onChange={onChange} />,
    );
    return screen.getByLabelText('Spacing');
  }

  it('does not commit while typing, then commits on blur', () => {
    const onChange = vi.fn();
    const input = renderInput(onChange);
    fireEvent.change(input, { target: { value: '2' } });
    fireEvent.change(input, { target: { value: '25' } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(input);
    expect(onChange.mock.calls).toEqual([[25]]);
  });

  it('commits on Enter', () => {
    const onChange = vi.fn();
    const input = renderInput(onChange);
    fireEvent.change(input, { target: { value: '30' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);
    expect(onChange.mock.calls).toEqual([[30]]);
  });

  it('commits arrow steps immediately, stepping from the typed text', () => {
    const onChange = vi.fn();
    const input = renderInput(onChange);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'ArrowDown', shiftKey: true });
    expect(onChange.mock.calls).toEqual([[11], [1]]);
    fireEvent.change(input, { target: { value: '40' } });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(41);
  });

  it('keeps decimal arrow steps clean', () => {
    const onChange = vi.fn();
    render(<LabeledNumberInput aria-label='Opacity' value={0.2} step={0.1} onChange={onChange} />);
    fireEvent.keyDown(screen.getByLabelText('Opacity'), { key: 'ArrowUp' });
    expect(onChange).toHaveBeenCalledWith(0.3);
  });
});
