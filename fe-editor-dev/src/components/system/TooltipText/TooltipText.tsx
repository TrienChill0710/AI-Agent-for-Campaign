'use client';

import classNames from 'classnames';
import { Button as RACButton } from 'react-aria-components';
import Tooltip, { type TooltipPlacement } from '@/components/system/Tooltip/Tooltip';
import { useTextOverflow } from '@/hooks/useTextOverflow';
import styles from './TooltipText.module.css';

interface TooltipTextProps {
  text: string;
  className?: string;
  triggerClassName?: string;
  placement?: TooltipPlacement;
  offset?: number;
  onPress?: () => void;
  excludeFromTabOrder?: boolean;
}

export default function TooltipText({
  text,
  className,
  triggerClassName,
  placement = 'top',
  offset,
  onPress,
  excludeFromTabOrder,
}: TooltipTextProps) {
  const { ref: textRef, isOverflowing } = useTextOverflow<HTMLSpanElement>();

  return (
    <Tooltip content={text} placement={placement} offset={offset} isDisabled={!isOverflowing}>
      <RACButton
        className={classNames(styles.trigger, triggerClassName)}
        aria-label={text}
        onPress={onPress}
        excludeFromTabOrder={excludeFromTabOrder}
      >
        <span ref={textRef} className={classNames(styles.content, className)}>
          {text}
        </span>
      </RACButton>
    </Tooltip>
  );
}
