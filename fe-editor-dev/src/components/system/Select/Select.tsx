'use client';

import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import type { SelectProps as RACSelectProps, SelectValueRenderProps } from 'react-aria-components';
import {
  Button,
  FieldError,
  Label,
  ListLayout,
  Popover,
  Select as RACSelect,
  SelectValue,
  Text,
  Virtualizer,
} from 'react-aria-components';
import type { ListBoxItemProps, ListBoxSectionProps } from '@/components/system/ListBox/ListBox';
import ListBox, { ListBoxItem, ListBoxSection } from '@/components/system/ListBox/ListBox';
import styles from '@/styles/system/Select.module.css';

// ── Types ──────────────────────────────────────────────────────────────
export type SelectionMode = 'single' | 'multiple';

const VIRTUALIZED_LAYOUT_OPTIONS = { rowHeight: 36, gap: 2 };

export interface SelectProps<T extends object, M extends SelectionMode = 'single'>
  extends Omit<RACSelectProps<T, M>, 'className' | 'children'> {
  label?: string;
  description?: string;
  errorMessage?: string;
  placeholder?: string;
  startContent?: ReactNode;
  children: ReactNode;
  className?: string;
  triggerClassName?: string;
  startContentClassName?: string;
  valueClassName?: string;
  placeholderClassName?: string;
  chevronClassName?: string;
  listboxClassName?: string;
  renderValue?: (props: SelectValueRenderProps<T>) => ReactNode;
  /**
   * Render only the visible options. Use for lists of a few hundred items or more.
   * Assumes flat, fixed-height items — not compatible with `SelectSection`.
   */
  virtualized?: boolean;
  /** Pin the popover to the trigger width and truncate long option labels. Implied by `virtualized`. */
  fitTriggerWidth?: boolean;
}

// ── Select ─────────────────────────────────────────────────────────────
export default function Select<T extends object, M extends SelectionMode = 'single'>({
  label,
  description,
  errorMessage,
  placeholder = 'Select an option',
  startContent,
  children,
  className,
  triggerClassName,
  startContentClassName,
  valueClassName,
  placeholderClassName,
  chevronClassName,
  listboxClassName,
  renderValue,
  virtualized,
  fitTriggerWidth = virtualized,
  ...props
}: SelectProps<T, M>) {
  const ariaLabel = props['aria-label'];
  const ariaLabelledBy = props['aria-labelledby'];
  const fallbackAriaLabel = !label && !ariaLabel && !ariaLabelledBy ? placeholder : undefined;

  const listBox = (
    <ListBox
      className={[
        styles.listbox,
        fitTriggerWidth && styles.listboxFitTrigger,
        virtualized && styles.listboxVirtualized,
        listboxClassName,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </ListBox>
  );

  return (
    <RACSelect
      {...props}
      aria-label={ariaLabel ?? fallbackAriaLabel}
      className={[styles.root, className].filter(Boolean).join(' ')}
    >
      {label && (
        <Label className={styles.label}>
          {label}
          {props.isRequired && <span className={styles.required}>*</span>}
        </Label>
      )}
      <Button className={[styles.trigger, triggerClassName].filter(Boolean).join(' ')}>
        {startContent && (
          <span className={[styles.startContent, startContentClassName].filter(Boolean).join(' ')}>
            {startContent}
          </span>
        )}
        <SelectValue className={[styles.value, valueClassName].filter(Boolean).join(' ')}>
          {({ isPlaceholder, defaultChildren, ...valueProps }) =>
            isPlaceholder ? (
              <span
                className={[styles.placeholder, placeholderClassName].filter(Boolean).join(' ')}
              >
                {placeholder}
              </span>
            ) : (
              (renderValue?.({
                isPlaceholder,
                ...valueProps,
              } as SelectValueRenderProps<T>) ?? defaultChildren)
            )
          }
        </SelectValue>
        <ChevronDown
          size={16}
          className={[styles.chevron, chevronClassName].filter(Boolean).join(' ')}
        />
      </Button>
      {description && (
        <Text slot='description' className={styles.description}>
          {description}
        </Text>
      )}
      <FieldError className={styles.errorText}>{errorMessage}</FieldError>
      <Popover className={styles.popover}>
        {virtualized ? (
          <Virtualizer layout={ListLayout} layoutOptions={VIRTUALIZED_LAYOUT_OPTIONS}>
            {listBox}
          </Virtualizer>
        ) : (
          listBox
        )}
      </Popover>
    </RACSelect>
  );
}

// ── Re-export ListBox components as Select sub-components ──────────────
export function SelectItem(props: ListBoxItemProps) {
  return <ListBoxItem {...props} />;
}

export function SelectSection<T extends object>(props: ListBoxSectionProps<T>) {
  return <ListBoxSection {...props} />;
}
