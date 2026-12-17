'use client';

import type { Key } from 'react-aria-components';
import Select, { SelectItem } from '@/components/system/Select/Select';
import styles from '@/styles/storefront-settings/inline-personalize-form.module.css';

export interface PersonalizeOptionSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
  /** Shown on the trigger while nothing is chosen. */
  placeholder?: string;
}

/**
 * One option dropdown in the buyer's form.
 *
 * Built on the system `Select` rather than a native `<select>`: the browser
 * draws a native menu at the OS layer, which no stylesheet can reach — it
 * arrives grey-on-grey with square corners, matching neither the design nor
 * the rest of the preview. The system component renders its own popover, so
 * the menu can be styled like everything else on screen.
 *
 * The trigger is restyled back to the storefront field it sits in; only the
 * popover keeps the system component's own look.
 */
export default function PersonalizeOptionSelect({
  label,
  value,
  onChange,
  options,
  placeholder,
}: PersonalizeOptionSelectProps) {
  return (
    <Select
      aria-label={label}
      placeholder={placeholder ?? 'Select...'}
      /* Empty string is this form's "nothing chosen"; RAC wants `null`. */
      selectedKey={value || null}
      onSelectionChange={(key: Key | null) => {
        if (key !== null) onChange(String(key));
      }}
      className={styles.selectRoot}
      triggerClassName={styles.selectTrigger}
      placeholderClassName={styles.selectPlaceholder}
    >
      {options.map((option) => (
        <SelectItem key={option} id={option}>
          {option}
        </SelectItem>
      ))}
    </Select>
  );
}
