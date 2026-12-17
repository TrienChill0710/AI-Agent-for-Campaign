'use client';

import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge, type BadgeTone } from './Badge';
import { AlignField, ChoiceField, InputField, type TextAlign } from './FieldRow';
import styles from './TextBlock.module.css';

export interface TextBlockValue {
  text: string;
  font: string;
  size: number;
  align: TextAlign;
}

export interface TextBlockProps {
  title: string;
  meta: string;
  badge?: { tone: BadgeTone; label: string };
  /** checkbox: create several layers · radio: pick one block for a textbox. */
  control: 'checkbox' | 'radio';
  /** Radio group name. */
  group?: string;
  selected: boolean;
  onSelectedChange?: (selected: boolean) => void;
  value: TextBlockValue;
  onChange?: (value: TextBlockValue) => void;
  fonts?: string[];
  /** Hover / focus, to highlight the matching region on the reference. */
  onActive?: (active: boolean) => void;
}

/** Fiora/Text block — one text block in a Setup text review. Fields have no labels to stay compact. */
export function TextBlock({
  title,
  meta,
  badge,
  control,
  group,
  selected,
  onSelectedChange,
  value,
  onChange,
  fonts = [],
  onActive,
}: TextBlockProps) {
  const set = (next: Partial<TextBlockValue>) => onChange?.({ ...value, ...next });
  return (
    <div
      className={styles.root}
      data-selected={selected || undefined}
      onPointerEnter={() => onActive?.(true)}
      onPointerLeave={() => onActive?.(false)}
      onFocus={() => onActive?.(true)}
      onBlur={() => onActive?.(false)}
    >
      <label className={styles.header}>
        <input
          type={control}
          name={group}
          className={styles.input}
          checked={selected}
          onChange={(event) => onSelectedChange?.(event.currentTarget.checked)}
        />
        <span className={styles.mark} data-kind={control} aria-hidden='true'>
          {control === 'checkbox' && <Check size={12} strokeWidth={3} />}
        </span>
        <span className={styles.title}>{title}</span>
        <span className={styles.meta}>{meta}</span>
        {badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
      </label>
      <div className={styles.content}>
        <InputField
          label={`${title} text`}
          hideLabel
          value={value.text}
          onChange={(text) => set({ text })}
        />
        <div className={styles.pair}>
          <ChoiceField
            className={styles.font}
            label={`${title} font`}
            hideLabel
            value={value.font}
            options={fonts}
            onChange={(font) => set({ font })}
          />
          <InputField
            className={styles.size}
            label={`${title} size`}
            hideLabel
            value={String(value.size)}
            onChange={(size) => set({ size: Number(size.replace(/\D/g, '')) || 0 })}
          />
        </div>
        <AlignField
          label={`${title} alignment`}
          hideLabel
          value={value.align}
          onChange={(align) => set({ align })}
        />
      </div>
    </div>
  );
}

/** A horizontal row of Text blocks (gap 8, clipped, scrolls sideways). */
export function TextBlockCarousel({ children, label }: { children: ReactNode; label: string }) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll the row
    <section className={styles.carousel} aria-label={label} tabIndex={0}>
      {children}
    </section>
  );
}
