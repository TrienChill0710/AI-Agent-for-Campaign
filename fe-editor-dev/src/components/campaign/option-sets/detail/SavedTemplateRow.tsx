'use client';

import classNames from 'classnames';
import { Check, Ellipsis } from 'lucide-react';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Button as RACButton } from 'react-aria-components';
import IconButton from '@/components/system/IconButton/IconButton';
import Menu, { MenuItem, MenuTrigger } from '@/components/system/Menu/Menu';

const NAME_TEXT_CLASS = 'text-(--content-neutral-medium) t14-medium';

const ACTION_ITEM_CLASS =
  'h-9 text-(--content-neutral-medium)! data-hovered:bg-(--background-neutral-light)! data-hovered:text-(--content-neutral-strong)! data-pressed:bg-(--background-neutral-light)!';

interface TemplateNameFieldProps {
  value: string;
  onChange: (value: string) => void;
  onCommit: () => void;
  onCancel: () => void;
}

function TemplateNameField({ value, onChange, onCommit, onCancel }: TemplateNameFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') onCommit();
    if (event.key === 'Escape') {
      event.stopPropagation();
      onCancel();
    }
  };

  return (
    <span className='relative inline-block max-w-full overflow-hidden border-(--content-neutral-medium) border-b border-dashed pb-0.75'>
      <span className={classNames(NAME_TEXT_CLASS, 'invisible block whitespace-pre pr-px')}>
        {value || ' '}
      </span>
      <input
        ref={inputRef}
        aria-label='Template name'
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onCommit}
        onKeyDown={handleKeyDown}
        className={classNames(
          NAME_TEXT_CLASS,
          'absolute inset-x-0 top-0 h-5 w-full bg-transparent p-0 outline-none',
        )}
      />
    </span>
  );
}

interface SavedTemplateRowProps {
  name: string;
  isSelected: boolean;
  renameValue: string | null;
  onSelect: () => void;
  onRenameStart: () => void;
  onRenameChange: (name: string) => void;
  onRenameCommit: () => void;
  onRenameCancel: () => void;
  onDelete: () => void;
}

export default function SavedTemplateRow({
  name,
  isSelected,
  renameValue,
  onSelect,
  onRenameStart,
  onRenameChange,
  onRenameCommit,
  onRenameCancel,
  onDelete,
}: SavedTemplateRowProps) {
  const [isActionsOpen, setIsActionsOpen] = useState(false);

  if (renameValue != null) {
    return (
      <div className='flex h-9 shrink-0 items-start pt-2 pr-2 pl-3'>
        <TemplateNameField
          value={renameValue}
          onChange={onRenameChange}
          onCommit={onRenameCommit}
          onCancel={onRenameCancel}
        />
      </div>
    );
  }

  const actionsLabel = `Actions for ${name}`;

  return (
    <div
      className={classNames(
        'group flex h-9 shrink-0 items-center gap-3 rounded-lg pr-2 transition-colors hover:bg-(--background-neutral-light)',
        isActionsOpen && 'bg-(--background-neutral-light)',
      )}
    >
      <RACButton
        className={classNames(
          't14-medium h-full min-w-0 flex-1 cursor-pointer truncate rounded-lg pl-3 text-left outline-none data-focus-visible:outline-2 data-focus-visible:outline-(--border-primary-default) data-focus-visible:-outline-offset-2',
          isSelected ? 'text-(--content-primary-default)' : 'text-(--content-neutral-medium)',
        )}
        onPress={onSelect}
      >
        {name}
      </RACButton>
      {isSelected && (
        <Check
          size={16}
          className={classNames(
            'shrink-0 text-(--content-primary-default)',
            isActionsOpen ? 'hidden' : 'group-focus-within:hidden group-hover:hidden',
          )}
          aria-hidden='true'
        />
      )}
      <span
        className={classNames(
          'shrink-0',
          isActionsOpen ? 'flex' : 'hidden group-focus-within:flex group-hover:flex',
        )}
      >
        <MenuTrigger isOpen={isActionsOpen} onOpenChange={setIsActionsOpen}>
          <IconButton
            size='24'
            className='rounded-lg!'
            aria-label={actionsLabel}
            icon={<Ellipsis size={16} aria-hidden='true' />}
          />
          <Menu
            placement='bottom start'
            offset={10}
            crossOffset={-4}
            aria-label={actionsLabel}
            className='w-28.5 min-w-0! gap-1!'
            popoverClassName='border-0! shadow-(--effect-elevation-bottom-100)!'
          >
            <MenuItem id='rename' className={ACTION_ITEM_CLASS} onAction={onRenameStart}>
              Rename
            </MenuItem>
            <MenuItem id='delete' className={ACTION_ITEM_CLASS} onAction={onDelete}>
              Delete
            </MenuItem>
          </Menu>
        </MenuTrigger>
      </span>
    </div>
  );
}
