'use client';
import debounce from 'lodash/debounce';
import { EllipsisVertical, Plus } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from 'react-aria-components';
import InfiniteScroll from '@/components/common/InfiniteScroll';
import Tag from '@/components/common/Tag';
import IconButton from '@/components/system/IconButton/IconButton';
import toast from '@/components/system/Toast/Toast';
import Menu, { MenuItem, MenuTrigger } from '@/components/system/Menu/Menu';
import { useRenameTag } from '@/hooks/tag/useRenameTag';
import { useTagList } from '@/hooks/tag/useTagList';
import type { TagRecord } from '@/types/library.types';

const TAG_NAME_MAX_LENGTH = 50;
const TAG_DROPDOWN_GAP = 24;
// Search row, label and the list at its max-h-60.
const TAG_DROPDOWN_HEIGHT = 360;
const sameTag = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

interface TagDropdownProps {
  selectedTags: string[];
  onAddTag: (tagName: string) => void;
  onRemoveTag?: (index: number) => void;
  onDeleteTag: (tagId: number) => void;
  onSelectTag: (tagId: number) => void;
}

export default function TagDropdown({
  selectedTags,
  onAddTag,
  onDeleteTag,
  onSelectTag,
}: TagDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [editingTagId, setEditingTagId] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);
  const [place, setPlace] = useState<{ top: number; right: number; maxHeight: number }>();
  const debouncedSetSearchRef = useRef(debounce((value: string) => setDebouncedSearch(value), 300));

  const renameTag = useRenameTag();

  // Cleanup debounce on unmount
  useEffect(() => {
    const debouncedFn = debouncedSetSearchRef.current;
    return () => debouncedFn.cancel();
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    debouncedSetSearchRef.current(value);
  };

  const {
    tags: allTags,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useTagList({ search: debouncedSearch || undefined, enabled: isOpen });

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setEditingTagId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fixed, so a scrolling panel cannot clip it: sits 24px left of the Tags row, and rises when
  // there is too little room below the row for the full list.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const fitToPanel = () => {
      const row = dropdownRef.current?.parentElement;
      if (!row) return;
      const rect = row.getBoundingClientRect();
      const panel = row.closest('aside')?.getBoundingClientRect();
      const bottom = panel?.bottom ?? window.innerHeight;
      const top = Math.max(panel?.top ?? 0, Math.min(rect.top, bottom - TAG_DROPDOWN_HEIGHT));
      setPlace({
        top,
        right: window.innerWidth - rect.left + TAG_DROPDOWN_GAP,
        maxHeight: bottom - top,
      });
    };
    fitToPanel();
    window.addEventListener('resize', fitToPanel);
    window.addEventListener('scroll', fitToPanel, true);
    return () => {
      window.removeEventListener('resize', fitToPanel);
      window.removeEventListener('scroll', fitToPanel, true);
    };
  }, [isOpen]);

  // Focus input when editing
  useEffect(() => {
    if (editingTagId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingTagId]);

  const typed = searchValue.trim();
  const existingTag = allTags.find((tag) => sameTag(tag.name, typed));
  const isOnItem = (name: string) => selectedTags.some((selected) => sameTag(selected, name));

  const closeDropdown = () => {
    setIsOpen(false);
    setSearchValue('');
    setDebouncedSearch('');
  };

  const handleCreateTag = () => {
    if (!typed) return;
    if (isOnItem(typed)) {
      toast.danger('Tag already exists');
      return;
    }
    if (existingTag) return;

    onAddTag(typed);
    setSearchValue('');
    setDebouncedSearch('');
  };

  const handleSelectTag = (tag: TagRecord) => {
    if (isOnItem(tag.name)) {
      toast.danger('Tag already exists');
      return;
    }
    onSelectTag(tag.id);
    closeDropdown();
  };

  const handleRemoveTagFromDropdown = (tagId: number) => {
    if (allTags.some((t) => t.id === tagId)) onDeleteTag(tagId);
  };

  const handleRenameTag = (tagId: number) => {
    const tag = allTags.find((t) => t.id === tagId);
    if (tag) {
      setEditingTagId(tagId);
      setEditingValue(tag.name);
    }
  };

  const handleSaveRename = () => {
    if (!editingTagId || !editingValue.trim()) {
      setEditingTagId(null);
      return;
    }

    const oldTag = allTags.find((t) => t.id === editingTagId);
    if (oldTag && oldTag.name !== editingValue.trim()) {
      renameTag.mutate({ id: editingTagId, name: editingValue.trim() });
    }
    setEditingTagId(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveRename();
    } else if (e.key === 'Escape') {
      setEditingTagId(null);
    }
  };

  return (
    <div ref={dropdownRef} className='flex'>
      <IconButton
        icon={
          <Plus size={16} className={isOpen ? 'text-(--content-primary-default)' : undefined} />
        }
        size='24'
        onPress={() => setIsOpen(!isOpen)}
        aria-label='Add tag'
        className={`rounded-lg! ${isOpen ? 'bg-(--background-primary-subtle)!' : ''}`}
      />

      {isOpen && (
        <div
          style={place}
          className='fixed flex w-(--width-tag-dropdown) flex-col overflow-hidden bg-(--background-common-surface) border border-(--border-neutral-light) rounded-xl shadow-(--effect-elevation-bottom-100) z-50'
        >
          <div className='shrink-0 p-4 border-b border-(--border-neutral-light)'>
            <input
              type='text'
              value={searchValue}
              onChange={(e) => handleSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                if (existingTag && !isOnItem(existingTag.name)) handleSelectTag(existingTag);
                else handleCreateTag();
              }}
              maxLength={TAG_NAME_MAX_LENGTH}
              placeholder='Search for an option'
              className='block w-full bg-transparent t12-medium text-(--content-neutral-strong) placeholder:t12-medium placeholder:text-(--content-neutral-medium) focus:outline-none'
            />
          </div>
          <div className='shrink-0 p-4'>
            <span className='block leading-4 t12-semibold text-(--content-neutral-medium)'>
              Select an option or create one
            </span>
          </div>
          {typed && !existingTag && searchValue === debouncedSearch && (
            <div className='shrink-0 p-(--padding-7) border-t border-(--border-neutral-light)'>
              <button
                type='button'
                onClick={handleCreateTag}
                className='flex items-center gap-2 text-xs text-(--content-neutral-strong) hover:bg-(--background-neutral-light) p-2 rounded-xl w-full'
              >
                <span className='t12-regular text-(--content-neutral-strong)'>Create</span>
                <Tag label={typed} />
              </button>
            </div>
          )}
          {/* Tags list */}
          {allTags.length > 0 && (
            <div className='flex min-h-0 flex-col px-4 pb-4'>
              <InfiniteScroll
                className='h-auto! max-h-60 min-h-0'
                sentinelClassName='h-2'
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                fetchNextPage={fetchNextPage}
              >
                <div className='flex flex-col gap-3 w-full'>
                  {allTags.map((tag) => (
                    <div key={tag.id} className='relative flex items-center justify-between w-full'>
                      {editingTagId === tag.id ? (
                        <input
                          ref={editInputRef}
                          type='text'
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onBlur={handleSaveRename}
                          onKeyDown={handleKeyDown}
                          className='px-2 py-1 border border-(--border-primary-default) rounded-lg text-xs text-(--content-neutral-strong) bg-transparent focus:outline-none min-w-[60px]' // design-allow-arbitrary: 60px min-width for tag rename input
                          style={{ width: `${editingValue.length * 7 + 20}px` }}
                        />
                      ) : (
                        <Tag
                          label={tag.name}
                          isSelected={selectedTags.includes(tag.name)}
                          onClick={() => handleSelectTag(tag)}
                        />
                      )}

                      {/* More button + Context menu */}
                      {editingTagId !== tag.id && (
                        <MenuTrigger>
                          <Button className='ml-1 p-1 hover:bg-(--border-neutral-light) rounded transition-colors cursor-pointer outline-none'>
                            <EllipsisVertical className='w-4 h-4' />
                          </Button>
                          <Menu
                            placement='bottom end'
                            className='min-w-0! p-1!'
                            onAction={(key) => {
                              if (key === 'rename') handleRenameTag(tag.id);
                              if (key === 'delete') handleRemoveTagFromDropdown(tag.id);
                            }}
                          >
                            <MenuItem id='rename' className='px-3! py-2! text-xs!'>
                              Rename
                            </MenuItem>
                            <MenuItem id='delete' className='px-3! py-2! text-xs!'>
                              Delete
                            </MenuItem>
                          </Menu>
                        </MenuTrigger>
                      )}
                    </div>
                  ))}
                </div>
              </InfiniteScroll>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
