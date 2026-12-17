'use client';

import { Check } from 'lucide-react';
import type React from 'react';
import { ListBoxItem } from 'react-aria-components';
import styles from './CalendarSelectItem.module.css';

export function CalendarSelectItem({
  id,
  label,
}: {
  id: string;
  label: string;
}): React.ReactElement {
  return (
    <ListBoxItem id={id} textValue={label} className={styles.item}>
      {label}
    </ListBoxItem>
  );
}

export function CalendarCheckboxItem({
  id,
  label,
}: {
  id: string;
  label: string;
}): React.ReactElement {
  return (
    <ListBoxItem id={id} textValue={label} className={styles.item}>
      {({ isSelected }) => (
        <>
          <span className={styles.box}>{isSelected && <Check size={12} aria-hidden />}</span>
          {label}
        </>
      )}
    </ListBoxItem>
  );
}
