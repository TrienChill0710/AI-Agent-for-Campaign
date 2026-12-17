'use client';

import type React from 'react';
import { isValidElement, useEffect, useRef, useState } from 'react';
import Tooltip from '@/components/system/Tooltip/Tooltip';

type IconProp = React.FC<React.SVGProps<SVGSVGElement>> | React.ReactNode;

interface LabeledNumberInputProps {
  label?: string;
  icon?: IconProp;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  suffixInline?: boolean;
  value: number | null;
  onChange: (value: number) => void;
  onDisplayChange?: (value: string) => void;
  onClear?: () => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  isMixed?: boolean;
  placeholder?: string;
  displayValue?: string;
  allowEmpty?: boolean;
  integerOnly?: boolean;
  allowNegative?: boolean;
  commitOnBlur?: boolean;
  defaultValue?: number;
  errorWhenEmpty?: boolean;
  revertWhenEmpty?: boolean;
  tooltip?: string;
  tooltipOffset?: number;
  onFocus?: React.FocusEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  'aria-label'?: string;
}

export const LabeledNumberInput: React.FC<LabeledNumberInputProps> = ({
  label,
  icon: Icon,
  prefix,
  suffix,
  suffixInline = false,
  value,
  onChange,
  onDisplayChange,
  onClear,
  min,
  max,
  step = 1,
  disabled = false,
  readOnly = false,
  className = '',
  isMixed = false,
  placeholder,
  displayValue,
  allowEmpty = false,
  integerOnly = false,
  allowNegative = false,
  commitOnBlur = false,
  defaultValue,
  errorWhenEmpty = false,
  revertWhenEmpty = false,
  tooltip,
  tooltipOffset,
  onFocus,
  onBlur,
  onKeyDown,
  'aria-label': ariaLabel,
}) => {
  const formatValue = (next: number | null): string =>
    next == null ? '' : String(integerOnly ? Math.round(next) : next);

  // Local string state allows the input to be empty while typing
  const [display, setDisplay] = useState(displayValue ?? formatValue(value));

  // Sync display when the external value changes (e.g. from canvas transforms)
  // biome-ignore lint/correctness/useExhaustiveDependencies: formatValue only depends on integerOnly
  useEffect(() => {
    setDisplay(displayValue ?? formatValue(value));
  }, [displayValue, value, integerOnly]);

  const isEmpty = display.trim() === '';
  // Whether the user typed since the field was last left. Parents may echo the typed text back
  // as `value`/`displayValue`, so "display matches value" does not mean "not typed".
  const typedRef = useRef(false);
  // A value set from outside the field (e.g. a font size scaled on the canvas) may lie outside
  // min/max; until the user types, the field keeps it instead of pulling it into range.
  const keepsOutOfRange = () =>
    !typedRef.current && !isMixed && value != null && clamp(value, min, max) !== value;

  const commitDisplay = (next: string) => {
    setDisplay(next);
    onDisplayChange?.(next);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = integerOnly ? sanitizeInteger(e.target.value, allowNegative) : e.target.value;
    typedRef.current = true;
    commitDisplay(raw);

    if (commitOnBlur) return;

    const parsed = parseFloat(raw);
    if (!Number.isNaN(parsed) && (min === undefined || parsed >= min)) {
      onChange(clamp(parsed, undefined, max));
    }
    // If empty, invalid, or below min, display stays as-is; value commits on blur
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const keepsValue = keepsOutOfRange();
    typedRef.current = false;
    const parsed = parseFloat(display);
    if (Number.isNaN(parsed) || display.trim() === '') {
      if (isMixed && display.trim() === '') {
        commitDisplay(displayValue ?? '');
        onBlur?.(e);
        return;
      }
      if (allowEmpty && display.trim() === '') {
        commitDisplay('');
        onClear?.();
        onBlur?.(e);
        return;
      }
      if (revertWhenEmpty) {
        commitDisplay(formatValue(value));
        onBlur?.(e);
        return;
      }
      // Default to defaultValue, then min, then 1 when empty
      const fallback = defaultValue ?? min ?? 1;
      onChange(fallback);
      commitDisplay(String(fallback));
    } else if (keepsValue && value != null) {
      onChange(value);
      commitDisplay(formatValue(value));
    } else {
      const clamped = clamp(parsed, min, max);
      onChange(clamped);
      commitDisplay(String(clamped));
    }
    onBlur?.(e);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (commitOnBlur && e.key === 'Enter') {
      e.currentTarget.blur();
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (readOnly) return;
      const hasTypedNumber = display.trim() !== '' && !Number.isNaN(Number(display));
      if (isMixed && value == null && !hasTypedNumber) return;
      const base = hasTypedNumber ? Number(display) : (value ?? 0);
      const delta = (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1) * step;
      // From a kept out-of-range value, a step moves toward the range instead of jumping into
      // it; the bound is the value as shown (rounded in an integer field).
      const bounds = keepsOutOfRange()
        ? rangeIncluding(Number(formatValue(value)), min, max)
        : ([min, max] as const);
      const next = clamp(roundToStep(base + delta, step), ...bounds);
      commitDisplay(String(next));
      onChange(next);
      return;
    }
    onKeyDown?.(e);
  };

  const fieldStateClass = readOnly
    ? 'border-(--border-neutral-light)'
    : errorWhenEmpty && isEmpty
      ? 'border-(--content-danger-default) focus-within:shadow-[0_0_0_2px_color-mix(in_srgb,var(--content-danger-default)_20%,transparent)]' // design-allow-arbitrary: legacy focus-ring shadow
      : 'border-(--border-neutral-light) [&:hover:not(:focus-within)]:border-(--border-primary-light-hover) focus-within:border-(--border-primary-light-selected) focus-within:shadow-[0_0_0_2px_color-mix(in_srgb,var(--border-primary-light-selected)_20%,transparent)]'; // design-allow-arbitrary: legacy focus-ring shadow

  const FieldTag = suffixInline ? 'label' : 'div';

  const input = (
    <input
      type={integerOnly ? 'text' : 'number'}
      inputMode={integerOnly ? 'numeric' : undefined}
      aria-label={ariaLabel}
      value={display}
      onChange={handleChange}
      onFocus={onFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      min={min}
      max={max}
      step={step}
      placeholder={placeholder}
      disabled={disabled}
      readOnly={readOnly}
      tabIndex={readOnly ? -1 : undefined}
      className={`${suffixInline ? 'absolute inset-0 size-full' : 'w-full'} text-xs font-normal text-(--content-neutral-strong) bg-transparent focus:outline-none leading-4 read-only:pointer-events-none read-only:select-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`} // design-allow-arbitrary: legacy layout/styling
    />
  );

  const field = (
    <FieldTag
      className={`flex items-center gap-1 flex-1 border rounded-xl px-1.75 py-2.25 transition-[border-color,box-shadow] duration-200 ${fieldStateClass} ${disabled ? 'opacity-50 cursor-not-allowed' : suffixInline && !readOnly ? 'cursor-text' : ''} ${readOnly ? 'cursor-not-allowed' : ''} ${className}`}
    >
      {prefix != null ? (
        <span className='shrink-0 whitespace-nowrap text-xs text-(--content-neutral-strong)'>
          {prefix}
        </span>
      ) : (
        renderIcon(Icon, label)
      )}
      {suffixInline ? (
        <span className='relative flex min-w-0 overflow-hidden'>
          <span
            aria-hidden='true'
            className='invisible whitespace-pre pr-px text-xs font-normal leading-4'
          >
            {display === '' ? placeholder || '0' : display}
          </span>
          {input}
        </span>
      ) : (
        input
      )}
      {suffix != null && (
        <span className='shrink-0 whitespace-nowrap text-xs text-(--content-neutral-strong)'>
          {suffix}
        </span>
      )}
    </FieldTag>
  );

  if (tooltip) {
    return (
      <Tooltip content={tooltip} offset={tooltipOffset}>
        <div className='contents'>{field}</div>
      </Tooltip>
    );
  }

  return field;
};

function renderIcon(Icon: IconProp | undefined, label?: string): React.ReactNode {
  if (Icon) {
    if (isValidElement(Icon)) {
      return (
        <span className='shrink-0 text-(--content-neutral-medium)' aria-hidden='true'>
          {Icon}
        </span>
      );
    }
    if (typeof Icon === 'function') {
      const IconComponent = Icon as React.FC<React.SVGProps<SVGSVGElement>>;
      return <IconComponent className='w-4 h-4 shrink-0 text-(--content-neutral-medium)' />;
    }
  }
  if (label) {
    return (
      <span className='text-xs text-(--content-neutral-medium) font-semibold w-4 shrink-0 text-center'>
        {label}
      </span>
    );
  }
  return null;
}

function sanitizeInteger(value: string, allowNegative: boolean): string {
  const decimal = /^\s*-?\d+\.\d+\s*$/.test(value)
    ? String(Math.abs(Math.round(Number(value))))
    : null;
  const digits = decimal ?? value.replace(/[^0-9]/g, '');
  if (allowNegative && value.trim().startsWith('-')) {
    return `-${digits}`;
  }
  return digits;
}

function roundToStep(val: number, step: number): number {
  const decimals = (String(step).split('.')[1] ?? '').length;
  return Number(val.toFixed(decimals));
}

/** min/max widened to include `value`, so a value already outside the range is not pulled in. */
function rangeIncluding(
  value: number,
  min?: number,
  max?: number,
): [number | undefined, number | undefined] {
  return [
    min === undefined ? undefined : Math.min(min, value),
    max === undefined ? undefined : Math.max(max, value),
  ];
}

function clamp(val: number, min?: number, max?: number): number {
  if (min !== undefined && val < min) return min;
  if (max !== undefined && val > max) return max;
  return val;
}
