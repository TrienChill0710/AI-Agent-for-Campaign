import { motion } from 'motion/react';
import type { SwitchProps as RACSwitchProps } from 'react-aria-components';
import { Switch as RACSwitch } from 'react-aria-components';
import styles from '@/styles/system/Toggle.module.css';

export type ToggleSize = 'small' | 'large';

export interface ToggleProps extends Omit<RACSwitchProps, 'className'> {
  size?: ToggleSize;
  className?: string;
}

export default function Toggle({ size = 'small', className, ...props }: ToggleProps) {
  const sizeClass = size === 'large' ? styles.large : styles.small;
  const thumbTravel = size === 'large' ? 20 : 12;

  return (
    <RACSwitch {...props} className={[styles.root, sizeClass, className].filter(Boolean).join(' ')}>
      {({ isSelected }) => (
        <div className={styles.track}>
          <motion.div
            className={styles.thumb}
            animate={{ x: isSelected ? thumbTravel : 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          />
        </div>
      )}
    </RACSwitch>
  );
}
