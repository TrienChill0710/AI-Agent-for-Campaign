import { motion } from 'motion/react';
import { forwardRef, type ReactNode } from 'react';
import type { ButtonProps as RACButtonProps } from 'react-aria-components';
import { Button as RACButton } from 'react-aria-components';
import styles from '@/styles/system/Button.module.css';

export type ButtonVariant = 'fill' | 'outline' | 'ghost';
export type ButtonColor = 'primary' | 'neutral';
export type ButtonSize = 'large' | 'medium' | 'small';
export type ButtonIcon = 'none' | 'left' | 'right';

export interface ButtonProps extends Omit<RACButtonProps, 'className'> {
  variant?: ButtonVariant;
  color?: ButtonColor;
  size?: ButtonSize;
  icon?: ButtonIcon;
  iconElement?: ReactNode;
  children?: ReactNode;
  className?: string;
  wrapperClassName?: string;
  /** Shrink slightly on press. Turn off where motion must stay fade-only. */
  pressScale?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'fill',
    color = 'primary',
    size = 'large',
    icon = 'none',
    iconElement,
    children,
    className,
    wrapperClassName,
    pressScale = true,
    ...props
  },
  ref,
) {
  return (
    <motion.div
      whileTap={pressScale ? { scale: 0.97 } : undefined}
      transition={{ duration: 0.1 }}
      className={wrapperClassName ?? 'inline-flex'}
    >
      <RACButton
        {...props}
        ref={ref}
        className={[styles.root, styles[variant], styles[color], styles[size], className]
          .filter(Boolean)
          .join(' ')}
      >
        {icon === 'left' && iconElement && (
          <span className={styles.icon} aria-hidden='true'>
            {iconElement}
          </span>
        )}
        {children && <span className={styles.label}>{children}</span>}
        {icon === 'right' && iconElement && (
          <span className={styles.icon} aria-hidden='true'>
            {iconElement}
          </span>
        )}
      </RACButton>
    </motion.div>
  );
});

export default Button;
