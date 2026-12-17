'use client';

import classNames from 'classnames';
import Select, { type SelectionMode, type SelectProps } from '@/components/system/Select/Select';

const TRIGGER_CLASS =
  'h-12! gap-2! rounded-none! border-0! bg-transparent! px-3! shadow-none! text-left';

export default function ConditionSelect<T extends object, M extends SelectionMode = 'single'>({
  className,
  triggerClassName,
  ...props
}: SelectProps<T, M>) {
  return (
    <Select
      {...props}
      className={classNames('min-w-0!', className ?? 'w-full!')}
      triggerClassName={classNames(TRIGGER_CLASS, triggerClassName)}
      startContentClassName='text-(--content-neutral-strong)'
      valueClassName='t12-regular! text-(--content-neutral-strong)'
      placeholderClassName='t12-regular! text-(--content-neutral-medium)'
      chevronClassName='text-(--content-neutral-strong)'
    />
  );
}
