import type React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, X } from 'lucide-react';
import Popover from '@/components/system/Popover/Popover';
import ListBox, { ListBoxItem } from '@/components/system/ListBox/ListBox';
import type { TextStyleGroup } from '@/stores/artwork/textStyleStore';
import EditStyleIcon from '@/assets/icons/artwork/edit-style.svg';
import selectStyles from '@/styles/system/Select.module.css';

export default function FolderSelect({
  groups,
  selectedGroupId,
  onSelect,
  onCreateGroup,
}: {
  groups: TextStyleGroup[];
  selectedGroupId: string;
  onSelect: (groupId: string) => void;
  onCreateGroup: (name: string) => string;
}): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [triggerWidth, setTriggerWidth] = useState<number>();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    if (open) setTriggerWidth(triggerRef.current?.offsetWidth);
  }, [open]);

  useEffect(() => {
    if (isCreatingFolder) inputRef.current?.focus();
  }, [isCreatingFolder]);

  const resetCreating = () => {
    setNewFolderName('');
    setIsCreatingFolder(false);
  };

  const handleConfirm = () => {
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    onCreateGroup(trimmed);
    resetCreating();
  };

  const selectedGroup = groups.find((g) => g.id === selectedGroupId);

  return (
    <>
      <div className={`${selectStyles.root} w-full!`} data-open={open || undefined}>
        <button
          ref={triggerRef}
          type='button'
          aria-label='Folder'
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className={`${selectStyles.trigger} h-9!`}
        >
          <span className={selectStyles.startContent}>
            <EditStyleIcon className='size-4 text-(--content-neutral-medium)' />
          </span>
          <span className={selectStyles.value}>
            {selectedGroup ? (
              selectedGroup.name
            ) : (
              <span className={selectStyles.placeholder}>Select folder</span>
            )}
          </span>
          <ChevronDown size={16} className={selectStyles.chevron} />
        </button>
      </div>

      <Popover
        isOpen={open}
        isNonModal
        triggerRef={triggerRef}
        placement='bottom start'
        offset={4}
        containerPadding={16}
        className={selectStyles.popover}
        onOpenChange={(next) => {
          if (!next) {
            setOpen(false);
            resetCreating();
          }
        }}
      >
        <div ref={contentRef} data-panel className='flex flex-col' style={{ width: triggerWidth }}>
          <ListBox
            aria-label='Folder'
            selectionMode='single'
            disallowEmptySelection
            selectedKeys={selectedGroupId ? [selectedGroupId] : []}
            onSelectionChange={(keys) => {
              const key = keys === 'all' ? undefined : [...keys][0];
              if (key != null) {
                onSelect(String(key));
                setOpen(false);
              }
            }}
            className={selectStyles.listbox}
          >
            {groups.map((group) => (
              <ListBoxItem key={group.id} id={group.id}>
                {group.name}
              </ListBoxItem>
            ))}
          </ListBox>

          <div className='flex flex-col bg-linear-to-b from-white/20 to-white p-2'>
            {isCreatingFolder ? (
              <div className='flex h-9 w-full items-center gap-2 rounded-xl border border-(--border-primary-light-selected) bg-(--background-common-inverse) py-2 pr-2 pl-3'>
                <input
                  ref={inputRef}
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirm();
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      resetCreating();
                    }
                  }}
                  placeholder='New folder'
                  className='t12-regular min-w-0 flex-1 bg-transparent text-(--content-neutral-strong) outline-none placeholder:text-(--content-neutral-medium)'
                />
                <button
                  type='button'
                  onClick={handleConfirm}
                  disabled={!newFolderName.trim()}
                  className='flex items-center justify-center cursor-pointer size-6 text-(--content-neutral-medium) disabled:cursor-not-allowed disabled:opacity-40 rounded-lg bg-(--background-neutral-light) hover:text-(--content-neutral-strong)'
                >
                  <Check size={16} />
                </button>
                <button
                  type='button'
                  onClick={resetCreating}
                  className='flex items-center justify-center cursor-pointer size-6 text-(--content-neutral-medium) disabled:cursor-not-allowed rounded-lg bg-(--background-neutral-light) hover:text-(--content-neutral-strong)'
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <button
                type='button'
                onClick={() => setIsCreatingFolder(true)}
                className='flex h-8 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-(--border-neutral-light) px-3 py-2'
              >
                <Plus size={16} className='text-(--content-neutral-strong)' />
                <span className='t12-bold text-(--content-neutral-strong)'>New folder</span>
              </button>
            )}
          </div>
        </div>
      </Popover>
    </>
  );
}
