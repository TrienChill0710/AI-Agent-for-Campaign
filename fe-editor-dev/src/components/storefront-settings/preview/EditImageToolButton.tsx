'use client';

import type { ComponentType, SVGProps } from 'react';
import type { EditImageAction } from '@/enums/storefront-settings.enum';
import { usePressAndHoldRepeat } from '@/hooks/usePressAndHoldRepeat';
import styles from '@/styles/storefront-settings/edit-image-toolbar.module.css';

export interface EditImageToolButtonProps {
  action: EditImageAction;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  /** `stepFactor` is 1 for a tap and a fraction of that for each held repeat. */
  onAction: (action: EditImageAction, stepFactor: number) => void;
}

/**
 * One round transform button in the `Edit image` toolbar.
 *
 * Its own component because each button needs its own press-and-hold timers, and
 * a hook cannot be called once per item inside the toolbar's `map`.
 *
 * Tapping steps once through `onClick`; holding adds a repeat at a smaller step
 * until the pointer is released or leaves the button. The two are split so the
 * tap still works for keyboards, screen readers and synthetic clicks, which
 * raise a click without ever emitting a pointer event — and the hook filters
 * out the click that a release raises at the end of a hold, so a glide does not
 * finish with an extra full-size step.
 */
export default function EditImageToolButton({
  action,
  Icon,
  label,
  onAction,
}: EditImageToolButtonProps) {
  const holdHandlers = usePressAndHoldRepeat((stepFactor) => onAction(action, stepFactor));

  return (
    <button
      type='button'
      className={styles.toolButton}
      aria-label={label}
      {...holdHandlers}
      /* Routed through the hook so the click raised by releasing a hold is
         swallowed — without it every glide would end with an extra full step.
         Spread order matters: this must come after `holdHandlers`, which carries
         its own `onClick`. */
      onClick={() => holdHandlers.onClick(() => onAction(action, 1))}
    >
      <Icon width={16} height={16} aria-hidden />
    </button>
  );
}
