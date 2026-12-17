'use client';

import LaptopIcon from '@/assets/icons/laptop.svg';
import SmartphoneIcon from '@/assets/icons/smartphone.svg';
import { PreviewDevice } from '@/enums/storefront-settings.enum';
import styles from '@/styles/storefront-settings/preview-pane.module.css';

const DEVICE_BUTTONS = [
  { device: PreviewDevice.DESKTOP, label: 'Preview desktop layout', Icon: LaptopIcon },
  { device: PreviewDevice.MOBILE, label: 'Preview mobile layout', Icon: SmartphoneIcon },
] as const;

export interface PreviewPaneHeaderProps {
  device: PreviewDevice;
  onDeviceChange: (device: PreviewDevice) => void;
}

/**
 * Live-preview header: the desktop / mobile toggle (Figma `175:72807` —
 * centred 88px tab, no painted pane title). Shared by the Product and Cart
 * previews so both tabs carry one control.
 */
export default function PreviewPaneHeader({ device, onDeviceChange }: PreviewPaneHeaderProps) {
  return (
    <div className={styles.paneHeader}>
      <h2 className='sr-only'>Live preview</h2>
      <div className={styles.deviceToggle}>
        {DEVICE_BUTTONS.map(({ device: value, label, Icon }) => (
          <button
            key={value}
            type='button'
            className={styles.deviceButton}
            aria-label={label}
            aria-pressed={device === value}
            onClick={() => onDeviceChange(value)}
          >
            <Icon width={12} height={12} aria-hidden />
          </button>
        ))}
      </div>
    </div>
  );
}
