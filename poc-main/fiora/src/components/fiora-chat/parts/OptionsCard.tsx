'use client';

import type { ReactNode } from 'react';
import { FioraButton } from './FioraButton';
import styles from './OptionsCard.module.css';

export interface OptionsCardAction {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

export interface OptionsCardProps {
  question: string;
  /** The Options slot: List options, Source options, a Reference preview, Field rows… 8 apart. */
  children: ReactNode;
  /** The one decision (e.g. "Apply 5 names"); disabled until it can be made. */
  primary: OptionsCardAction;
  /** A low-emphasis action on the left (Regenerate, Keep current, Back). */
  secondary?: OptionsCardAction;
  disabled?: boolean;
}

/** Fiora/Question card with an Options slot — for choices that need more than a list of words. */
export function OptionsCard({
  question,
  children,
  primary,
  secondary,
  disabled,
}: OptionsCardProps) {
  return (
    <section className={styles.card} aria-label={question}>
      <p className={styles.question}>{question}</p>
      <div className={styles.slot}>{children}</div>
      <div className={styles.actions}>
        {secondary && (
          <FioraButton
            emphasis='ghost'
            onPress={secondary.onPress}
            isDisabled={disabled || secondary.disabled}
          >
            {secondary.label}
          </FioraButton>
        )}
        <span className={styles.spacer} />
        <FioraButton
          emphasis='primary'
          onPress={primary.onPress}
          isDisabled={disabled || primary.disabled}
        >
          {primary.label}
        </FioraButton>
      </div>
    </section>
  );
}

/** A small label inside the Options slot, e.g. "Preview". */
export function SlotLabel({ children }: { children: ReactNode }) {
  return <p className={styles.slotLabel}>{children}</p>;
}
