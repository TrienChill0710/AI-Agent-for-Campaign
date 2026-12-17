'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import type { PopoverProps } from 'react-aria-components';
import Menu, { MenuItem, MenuTrigger } from '@/components/system/Menu/Menu';
import type { SelectionItem } from '@/types/campaign.types';

const EMPTY_LABEL = 'Unable to load mockups. Please edit Step 1 and reselect your mockups.';

interface MockupMenuProps {
  mockups: SelectionItem[];
  trigger: ReactNode;
  onPick: (mockupId: string) => void;
  onOpenChange?: (isOpen: boolean) => void;
  placement?: PopoverProps['placement'];
}

export default function MockupMenu({
  mockups,
  trigger,
  onPick,
  onOpenChange,
  placement = 'bottom end',
}: MockupMenuProps) {
  return (
    <MenuTrigger onOpenChange={onOpenChange}>
      {trigger}
      <Menu aria-label='Mockups' className='w-(--width-menu-320) max-h-115!' placement={placement}>
        {mockups.length === 0 ? (
          <MenuItem id='__empty__' isDisabled className='text-(--content-neutral-medium)!'>
            {EMPTY_LABEL}
          </MenuItem>
        ) : (
          mockups.map((mockup) => (
            <MenuItem
              key={mockup.id}
              id={mockup.id}
              className='text-(--content-neutral-medium)!'
              onAction={() => onPick(mockup.id)}
              startContent={
                <Image
                  width={48}
                  height={48}
                  unoptimized
                  className='h-12 w-12 rounded-(--radius-6) border border-(--border-neutral-light) object-cover'
                  src={mockup.thumbnail ?? ''}
                  alt=''
                />
              }
            >
              {mockup.title}
            </MenuItem>
          ))
        )}
      </Menu>
    </MenuTrigger>
  );
}
