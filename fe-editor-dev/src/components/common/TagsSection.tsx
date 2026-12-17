'use client';

import Tag from '@/components/common/Tag';
import TagDropdown from '@/components/library/collection/TagDropdown';

export interface TagsSectionProps {
  tags?: string[];
  onAddTag: (tagName: string) => void;
  onRemoveTag: (index: number) => void;
  onDeleteTag: (tagId: number) => void;
  onSelectTag: (tagId: number) => void;
  className?: string;
}

export default function TagsSection({
  tags = [],
  onAddTag,
  onRemoveTag,
  onDeleteTag,
  onSelectTag,
  className = '',
}: TagsSectionProps) {
  return (
    <div className={`py-4 border-y border-(--border-neutral-light) px-4 ${className}`}>
      <div className='flex items-center justify-between relative'>
        <span className='text-xs font-semibold leading-4 text-(--content-neutral-strong)'>
          Tags
        </span>
        <TagDropdown
          selectedTags={tags}
          onAddTag={onAddTag}
          onRemoveTag={onRemoveTag}
          onDeleteTag={onDeleteTag}
          onSelectTag={onSelectTag}
        />
      </div>
      <div className='mt-(--margin-3) flex flex-wrap gap-1 empty:hidden'>
        {tags.map((tag, index) => (
          <Tag key={index} label={tag} onRemove={() => onRemoveTag(index)} />
        ))}
      </div>
    </div>
  );
}
