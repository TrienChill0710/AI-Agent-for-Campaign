'use client';

import { Check, Copy } from 'lucide-react';
import type { SentAttachment } from '../engine/types';
import { ContextChip } from './ContextChip';
import { FioraIconButton } from './FioraIconButton';
import { HoverTip } from './HoverTip';
import { useCopiedFlag } from './ResponseActions';
import { SwapIcon } from './SwapIcon';
import { formatChatTime, TimeDivider } from './TimeDivider';
import styles from './UserMessage.module.css';

export interface UserMessageProps {
  text: string;
  attachments?: SentAttachment[];
  /** When sent. Without a time divider above, hovering the bubble shows it. */
  sentAt?: Date;
  /** Put a Fiora/Time divider for `sentAt` above the message (16 below it). */
  divider?: boolean;
  /** Force the hover look, for the component gallery. */
  forceHover?: boolean;
  /** Chips become buttons: pressing one selects its layers on the canvas. */
  onChipPress?: (item: SentAttachment) => void;
  /** Pointer over a chip (or null when it leaves): the host lights up its layers. */
  onChipHover?: (item: SentAttachment | null) => void;
}

/** Fiora/User message — right-aligned bubble. No edit; hover shows Copy on the left. */
export function UserMessage({
  text,
  attachments = [],
  sentAt,
  divider,
  forceHover,
  onChipPress,
  onChipHover,
}: UserMessageProps) {
  const message = (
    <Message
      text={text}
      attachments={attachments}
      forceHover={forceHover}
      onChipPress={onChipPress}
      onChipHover={onChipHover}
      sentAt={divider ? undefined : sentAt}
    />
  );
  if (!divider || !sentAt) return message;
  return (
    <div className={styles.withDivider}>
      <TimeDivider at={sentAt} />
      {message}
    </div>
  );
}

function Message({
  text,
  attachments,
  sentAt,
  forceHover,
  onChipPress,
  onChipHover,
}: Omit<UserMessageProps, 'divider' | 'attachments'> & { attachments: SentAttachment[] }) {
  const copied = useCopiedFlag();
  return (
    <div className={[styles.root, forceHover && styles.hover].filter(Boolean).join(' ')}>
      {attachments.length > 0 && (
        <div className={styles.attachments}>
          {attachments.map((item) => {
            const chip = (
              <ContextChip
                key={item.id}
                kind={item.kind}
                label={item.label}
                thumbUrl={item.thumbUrl}
              />
            );
            return onChipPress ? (
              <button
                key={item.id}
                type='button'
                className={styles.chipButton}
                aria-label={`Select ${item.label} on the canvas`}
                onClick={() => onChipPress(item)}
                onPointerEnter={() => onChipHover?.(item)}
                onPointerLeave={() => onChipHover?.(null)}
              >
                {chip}
              </button>
            ) : (
              chip
            );
          })}
        </div>
      )}
      {text && (
        <div className={styles.row}>
          <FioraIconButton
            className={styles.copy}
            aria-label={copied.value ? 'Copied' : 'Copy message'}
            onPress={() => {
              void navigator.clipboard?.writeText(text);
              copied.flash();
            }}
          >
            <SwapIcon swapKey={copied.value ? 'check' : 'copy'}>
              {copied.value ? <Check size={16} /> : <Copy size={16} />}
            </SwapIcon>
          </FioraIconButton>
          {sentAt ? (
            <HoverTip content={formatChatTime(sentAt)}>
              <div className={styles.bubble}>{text}</div>
            </HoverTip>
          ) : (
            <div className={styles.bubble}>{text}</div>
          )}
        </div>
      )}
    </div>
  );
}
