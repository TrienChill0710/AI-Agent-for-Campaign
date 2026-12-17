import { motion } from 'motion/react';
import type { ReactNode, RefObject } from 'react';
import { Tooltip as RACTooltip, TooltipTrigger } from 'react-aria-components';
import styles from '@/styles/system/Tooltip.module.css';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

export type TooltipSize = 'small' | 'medium';

export interface TooltipProps {
  children: ReactNode;
  content: ReactNode;
  placement?: TooltipPlacement;
  offset?: number;
  size?: TooltipSize;
  delay?: number;
  closeDelay?: number;
  isDisabled?: boolean;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  className?: string;
  triggerRef?: RefObject<Element | null>;
}

export default function Tooltip({
  children,
  content,
  placement = 'top',
  offset,
  size = 'small',
  delay = 300,
  closeDelay = 200,
  isDisabled,
  isOpen,
  onOpenChange,
  className,
  triggerRef,
}: TooltipProps) {
  return (
    <TooltipTrigger
      delay={delay}
      closeDelay={closeDelay}
      isDisabled={isDisabled}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      {children}
      <RACTooltip
        placement={placement}
        offset={offset}
        triggerRef={triggerRef}
        className={[styles.tooltip, size === 'medium' && styles.medium, className]
          .filter(Boolean)
          .join(' ')}
      >
        <motion.span
          className={styles.content}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
        >
          {content}
        </motion.span>
      </RACTooltip>
    </TooltipTrigger>
  );
}
