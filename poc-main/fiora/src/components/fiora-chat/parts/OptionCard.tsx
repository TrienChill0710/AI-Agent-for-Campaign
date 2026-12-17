'use client';

import { Check, ChevronRight, type LucideIcon } from 'lucide-react';
import { Button } from 'react-aria-components';
import styles from './OptionCard.module.css';

export interface OptionCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  selected?: boolean;
  isDisabled?: boolean;
  onPress?: () => void;
}

/** Fiora/Option card — one way forward (choose on canvas, upload a file). */
export function OptionCard({
  icon: Icon,
  title,
  description,
  selected,
  isDisabled,
  onPress,
}: OptionCardProps) {
  return (
    <Button
      className={styles.root}
      isDisabled={isDisabled}
      aria-pressed={selected || undefined}
      onPress={onPress}
    >
      <Icon size={18} aria-hidden='true' className={styles.icon} />
      <span className={styles.detail}>
        <span className={styles.title}>{title}</span>
        <small className={styles.description}>{description}</small>
      </span>
      {selected ? (
        <Check size={16} aria-hidden='true' />
      ) : (
        <ChevronRight size={14} aria-hidden='true' className={styles.chevron} />
      )}
    </Button>
  );
}
