'use client';

import { Button, Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components';
import CheckIcon from '@/assets/icons/check-20.svg';
import LaptopIcon from '@/assets/icons/laptop.svg';
import SmartphoneIcon from '@/assets/icons/smartphone.svg';
import { PreviewDevice } from '@/enums/storefront-settings.enum';
import styles from '@/styles/storefront-settings/device-scope-select.module.css';

const DEVICE_OPTIONS: ReadonlyArray<{ id: PreviewDevice; label: string }> = [
  { id: PreviewDevice.DESKTOP, label: 'Desktop' },
  { id: PreviewDevice.MOBILE, label: 'Mobile' },
];

/** Glyph for each device, used on both the trigger and its menu row. */
const DEVICE_ICON = {
  [PreviewDevice.DESKTOP]: LaptopIcon,
  [PreviewDevice.MOBILE]: SmartphoneIcon,
} as const;

export interface DeviceScopeSelectProps {
  value: PreviewDevice;
  onChange: (value: PreviewDevice) => void;
  /** Names the control for assistive tech, e.g. `Show personalized options`. */
  sectionLabel: string;
}

/**
 * Device-scope picker on a section header (Figma trigger `190:227786`,
 * popover `190:229919`).
 *
 * The glyph beside a section title is a real control, not a label: it opens a
 * two-row menu (`Desktop` / `Mobile`) and marks the current device with a pink
 * check.
 *
 * Composed from `react-aria-components` rather than `system/Menu`, whose
 * `min-width: 256px` and `radius-12` popover contradict this 162 × 96 / radius-16
 * menu. Widening the shared primitive would change every other menu in the app.
 */
export default function DeviceScopeSelect({
  value,
  onChange,
  sectionLabel,
}: DeviceScopeSelectProps) {
  const TriggerIcon = DEVICE_ICON[value];
  const selectedLabel = DEVICE_OPTIONS.find((option) => option.id === value)?.label ?? '';

  return (
    <MenuTrigger>
      <Button
        className={styles.trigger}
        aria-label={`${sectionLabel} — applies to ${selectedLabel}`}
      >
        <TriggerIcon width={20} height={20} aria-hidden />
      </Button>

      <Popover className={styles.popover} placement='bottom start' offset={4}>
        <Menu
          className={styles.menu}
          selectionMode='single'
          selectedKeys={[value]}
          onAction={(key) => onChange(key as PreviewDevice)}
        >
          {DEVICE_OPTIONS.map((option) => {
            const OptionIcon = DEVICE_ICON[option.id];
            return (
              <MenuItem
                key={option.id}
                id={option.id}
                className={styles.item}
                textValue={option.label}
              >
                <OptionIcon width={20} height={20} className={styles.itemIcon} aria-hidden />
                <span className={styles.itemLabel}>{option.label}</span>
                {option.id === value && (
                  <CheckIcon width={20} height={20} className={styles.check} aria-hidden />
                )}
              </MenuItem>
            );
          })}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}
