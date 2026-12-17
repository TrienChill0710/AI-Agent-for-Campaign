import type React from 'react';
import { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Plus, X } from 'lucide-react';
import SearchField from '@/components/system/SearchField/SearchField';
import IconButton from '@/components/system/IconButton/IconButton';
import Button from '@/components/system/Button/Button';
import { useTextStyleStore, type TextStyle } from '@/stores/artwork/textStyleStore';
import { useScrollFade } from '@/hooks/useScrollFade.hook';
import { Collapsible, ScrollFade } from '@/components/artwork/editor/panels/shared';
import StyleRow from './StyleRow';

export default function StyleListView({
  layerId,
  onApplyStyle,
  onClose,
  onOpenCreate,
  onOpenEdit,
}: {
  layerId: string | null;
  onApplyStyle: (style: TextStyle) => void;
  onClose: () => void;
  onOpenCreate: () => void;
  onOpenEdit: (styleId: string) => void;
}): React.ReactElement {
  const groups = useTextStyleStore((state) => state.groups);
  const appliedStyleId = useTextStyleStore((state) =>
    layerId ? state.appliedByLayer[layerId] : undefined,
  );
  const applyToLayer = useTextStyleStore((state) => state.applyToLayer);

  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);
  const { showFade, updateFade } = useScrollFade(scrollRef);

  const normalizedQuery = query.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const visibleGroups = useMemo(() => {
    if (!isSearching) return groups;
    return groups
      .map((group) => ({
        ...group,
        styles: group.styles.filter((style) => style.name.toLowerCase().includes(normalizedQuery)),
      }))
      .filter((group) => group.styles.length > 0);
  }, [groups, isSearching, normalizedQuery]);

  const isEmpty = groups.every((group) => group.styles.length === 0);

  const handleApply = (style: TextStyle) => {
    if (layerId) applyToLayer(layerId, style.id);
    onApplyStyle(style);
    onClose();
  };

  const toggleCollapsed = (groupId: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <div className='flex shrink-0 items-center gap-4 px-4 pt-5'>
        <p className='t12-semibold flex-1 truncate text-(--content-neutral-medium)'>Text Style</p>
        <IconButton
          size='24'
          icon={<X className='text-(--content-neutral-medium)' size={16} />}
          onPress={onClose}
          aria-label='Close'
          className='rounded-lg!'
        />
      </div>

      <div className='shrink-0 px-4 pb-2.5 pt-3'>
        <SearchField
          aria-label='Search text styles'
          value={query}
          onChange={setQuery}
          placeholder='Search'
        />
      </div>

      <div className='relative min-h-0 flex-1'>
        <div
          ref={scrollRef}
          onScroll={updateFade}
          className='flex h-full flex-col gap-1 overflow-y-auto pb-4 pl-4 pr-4'
        >
          {isEmpty ? (
            <div className='flex flex-1 flex-col items-center justify-center gap-3 py-8 text-center'>
              <p className='t12-medium text-(--content-neutral-medium)'>No text styles yet</p>
            </div>
          ) : visibleGroups.length === 0 ? (
            <p className='t12-medium py-8 text-center text-(--content-neutral-medium)'>
              No results
            </p>
          ) : (
            visibleGroups.map((group) => {
              const isCollapsed = !isSearching && collapsed.has(group.id);
              return (
                <div key={group.id} className='flex flex-col pb-2'>
                  <div className='flex items-center gap-3 rounded-lg py-1 pr-1'>
                    <p className='t12-semibold flex-1 truncate text-(--content-neutral-strong)'>
                      {group.name}
                    </p>
                    <button
                      type='button'
                      aria-label={isCollapsed ? `Expand ${group.name}` : `Collapse ${group.name}`}
                      onClick={() => toggleCollapsed(group.id)}
                      className='flex size-6 cursor-pointer items-center justify-center rounded-md text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-light) hover:text-(--content-neutral-strong)'
                    >
                      {isCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                    </button>
                  </div>

                  <Collapsible collapsed={isCollapsed}>
                    <div className='flex flex-col gap-1 pt-1'>
                      {group.styles.map((style) => (
                        <StyleRow
                          key={style.id}
                          style={style}
                          selected={style.id === appliedStyleId}
                          onApply={() => handleApply(style)}
                          onEdit={() => onOpenEdit(style.id)}
                        />
                      ))}
                    </div>
                  </Collapsible>
                </div>
              );
            })
          )}
        </div>
        <ScrollFade visible={showFade} />
      </div>

      <div className='shrink-0 px-4 py-5'>
        <Button
          variant='outline'
          color='neutral'
          size='small'
          icon='left'
          iconElement={<Plus size={16} />}
          onPress={onOpenCreate}
          wrapperClassName='flex w-full'
          className='w-full'
        >
          Add style
        </Button>
      </div>
    </div>
  );
}
