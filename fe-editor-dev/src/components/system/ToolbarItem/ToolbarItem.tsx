import type { ReactNode } from 'react';
import type { ToggleButtonProps } from 'react-aria-components';
import { ToggleButton } from 'react-aria-components';
import styles from '@/styles/system/ToolbarItem.module.css';

export type ToolbarItemSize = 'small' | 'medium';

export interface ToolbarItemProps extends Omit<ToggleButtonProps, 'className' | 'children'> {
  children: ReactNode;
  size?: ToolbarItemSize;
  className?: string;
}

export default function ToolbarItem({
  children,
  size = 'small',
  className,
  ...props
}: ToolbarItemProps) {
  const sizeClass = size === 'medium' ? styles.medium : styles.small;

  return (
    <ToggleButton
      {...props}
      className={({ isSelected, isHovered, isFocusVisible, isDisabled }) =>
        [
          styles.root,
          sizeClass,
          isSelected && styles.selected,
          isHovered && styles.hovered,
          isFocusVisible && styles.focusVisible,
          isDisabled && styles.disabled,
          className,
        ]
          .filter(Boolean)
          .join(' ')
      }
    >
      <span className={styles.icon}>{children}</span>
    </ToggleButton>
  );
}
