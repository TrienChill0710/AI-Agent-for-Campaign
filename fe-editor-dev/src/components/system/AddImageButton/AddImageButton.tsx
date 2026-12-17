import { Plus } from 'lucide-react';
import type { ButtonProps as RACButtonProps } from 'react-aria-components';
import { Button as RACButton } from 'react-aria-components';
import styles from '@/styles/system/AddImageButton.module.css';

export interface AddImageButtonProps extends Omit<RACButtonProps, 'className'> {
  className?: string;
}

export default function AddImageButton({ className, ...props }: AddImageButtonProps) {
  return (
    <RACButton
      {...props}
      className={({ isHovered, isPressed }) =>
        [styles.root, isHovered && styles.hovered, isPressed && styles.pressed, className]
          .filter(Boolean)
          .join(' ')
      }
      aria-label='Add image'
    >
      <Plus size={24} className={styles.icon} aria-hidden='true' />
    </RACButton>
  );
}
