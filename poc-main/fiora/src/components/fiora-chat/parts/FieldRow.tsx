'use client';

import { AlignCenter, AlignLeft, AlignRight, ChevronDown } from 'lucide-react';
import { useId } from 'react';
import styles from './FieldRow.module.css';

export type TextAlign = 'left' | 'center' | 'right';

interface BaseProps {
  label: string;
  /** Hide the label (inside a Text block). The field keeps it as its accessible name. */
  hideLabel?: boolean;
  className?: string;
}

/** Fiora/Field row · Input — text content, prefix, suffix, size. */
export function InputField({
  label,
  hideLabel,
  className,
  value,
  placeholder,
  onChange,
}: BaseProps & { value: string; placeholder?: string; onChange?: (value: string) => void }) {
  const id = useId();
  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <Label id={id} label={label} hidden={hideLabel} />
      <input
        id={id}
        className={styles.box}
        value={value}
        placeholder={placeholder}
        readOnly={!onChange}
        onChange={(event) => onChange?.(event.currentTarget.value)}
      />
    </div>
  );
}

/** Fiora/Field row · Select — font, separator, letter case. */
export function ChoiceField({
  label,
  hideLabel,
  className,
  value,
  options,
  onChange,
}: BaseProps & { value: string; options: string[]; onChange?: (value: string) => void }) {
  const id = useId();
  const list = options.includes(value) ? options : [value, ...options];
  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <Label id={id} label={label} hidden={hideLabel} />
      <span className={styles.selectWrap}>
        <select
          id={id}
          className={`${styles.box} ${styles.select}`}
          value={value}
          onChange={(event) => onChange?.(event.currentTarget.value)}
        >
          {list.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <ChevronDown size={16} className={styles.chevron} aria-hidden='true' />
      </span>
    </div>
  );
}

const ALIGN_ICONS = { left: AlignLeft, center: AlignCenter, right: AlignRight } as const;

/** Fiora/Field row · Segmented — text alignment. */
export function AlignField({
  label,
  hideLabel,
  className,
  value,
  onChange,
}: BaseProps & { value: TextAlign; onChange?: (value: TextAlign) => void }) {
  const id = useId();
  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <Label id={id} label={label} hidden={hideLabel} />
      <fieldset className={styles.segmented} aria-labelledby={id}>
        {(['left', 'center', 'right'] as const).map((align) => {
          const Icon = ALIGN_ICONS[align];
          return (
            <button
              key={align}
              type='button'
              aria-pressed={value === align}
              aria-label={`Align ${align}`}
              className={styles.segment}
              onClick={() => onChange?.(align)}
            >
              <Icon size={16} />
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}

/** Fiora/Field row · Toggle — e.g. sequential numbering. */
export function ToggleField({
  label,
  className,
  checked,
  onChange,
}: Omit<BaseProps, 'hideLabel'> & { checked: boolean; onChange?: (checked: boolean) => void }) {
  return (
    <label className={[styles.toggleRow, className].filter(Boolean).join(' ')}>
      <span className={styles.label}>{label}</span>
      <input
        type='checkbox'
        role='switch'
        aria-checked={checked}
        className={styles.switchInput}
        checked={checked}
        onChange={(event) => onChange?.(event.currentTarget.checked)}
      />
      <span className={styles.switch} aria-hidden='true' />
    </label>
  );
}

function Label({ id, label, hidden }: { id: string; label: string; hidden?: boolean }) {
  return (
    <label htmlFor={id} className={hidden ? styles.srOnly : styles.label}>
      {label}
    </label>
  );
}
