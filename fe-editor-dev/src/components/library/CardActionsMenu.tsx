'use client';

import { Ellipsis } from 'lucide-react';
import type { ComponentProps, RefObject } from 'react';
import { Button as RACButton } from 'react-aria-components';
import Menu, { MenuItem, MenuTrigger } from '@/components/system/Menu/Menu';

/**
 * These menus open with their first row focused, and the shared menu rings a
 * focused row. Fill the row instead, the way hovering does.
 */
const ITEM = [
  'text-(--content-neutral-medium)!',
  'data-hovered:text-(--content-primary-default)!',
  'data-focus-visible:outline-none!',
  'data-focus-visible:bg-(--background-primary-subtle)!',
  'data-focus-visible:text-(--content-primary-default)!',
].join(' ');

export interface CardMenuItem {
  key: string;
  label: string;
  onAction?: () => void;
}

/**
 * Hidden until the card is hovered or focused, but only by opacity: `invisible`
 * would also take it out of the tab order and away from touch.
 */
export const CARD_MENU_TRIGGER = [
  'flex size-9 cursor-pointer items-center justify-center rounded-xl',
  'text-(--content-neutral-medium) transition outline-none',
  'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 aria-expanded:opacity-100',
  'hover:bg-(--background-neutral-light-hover)',
  'aria-expanded:bg-(--background-neutral-light-hover) aria-expanded:text-(--content-neutral-strong)',
  'focus-visible:opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--border-primary-default)',
].join(' ');

/**
 * Closing the menu with a click hands focus back to the "…" button, and the browser then
 * counts it as keyboard focus; React Aria's own `data-focus-visible` follows the real input.
 */
const TRIGGER = CARD_MENU_TRIGGER.replace(
  ' focus-visible:opacity-100',
  ' data-focus-visible:opacity-100',
).replace('group-focus-within:opacity-100', 'group-has-data-focus-visible:opacity-100');
const MENU = 'w-45! min-w-45! gap-1!';

interface CardActionsMenuProps {
  name: string;
  /** Rows without an `onAction` have nothing to run, so they are left out. */
  items: CardMenuItem[];
  onOpenChange?: (isOpen: boolean) => void;
  /** Exposes the "…" button, e.g. to anchor a popover beside it. */
  triggerRef?: RefObject<HTMLButtonElement | null>;
  /** Keeps the "…" button shown while something it opened (a popover) is still up. */
  isTriggerPinned?: boolean;
  /** Replaces the card trigger, e.g. the round button a colour swatch shows; start from CARD_MENU_TRIGGER to keep the hover reveal. */
  triggerClassName?: string;
  placement?: ComponentProps<typeof Menu>['placement'];
  /** Replaces the menu's width/gap classes. */
  menuClassName?: string;
  /** Replaces the row classes. */
  itemClassName?: string;
}

export default function CardActionsMenu({
  name,
  items,
  onOpenChange,
  triggerRef,
  isTriggerPinned = false,
  triggerClassName = TRIGGER,
  placement = 'top end',
  menuClassName = MENU,
  itemClassName = ITEM,
}: CardActionsMenuProps) {
  const runnable = items.filter((item) => item.onAction);

  return (
    <span
      className='shrink-0'
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <MenuTrigger onOpenChange={onOpenChange}>
        <RACButton
          ref={triggerRef}
          aria-label={`Actions for ${name}`}
          className={[triggerClassName, isTriggerPinned && 'opacity-100'].filter(Boolean).join(' ')}
        >
          <Ellipsis size={20} />
        </RACButton>

        <Menu
          placement={placement}
          offset={10}
          aria-label={`Actions for ${name}`}
          className={menuClassName}
          popoverClassName='border-0!'
        >
          {runnable.map((item) => (
            <MenuItem key={item.key} className={itemClassName} onAction={item.onAction}>
              {item.label}
            </MenuItem>
          ))}
        </Menu>
      </MenuTrigger>
    </span>
  );
}
