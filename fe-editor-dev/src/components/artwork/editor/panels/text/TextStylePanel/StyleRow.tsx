import type React from 'react';
import { Check, Settings2 } from 'lucide-react';
import { textStyleDescriptor, type TextStyle } from '@/stores/artwork/textStyleStore';

export default function StyleRow({
  style,
  selected,
  onApply,
  onEdit,
}: {
  style: TextStyle;
  selected: boolean;
  onApply: () => void;
  onEdit: () => void;
}): React.ReactElement {
  return (
    <div
      className={`group/row relative flex w-full items-center justify-between radius-10 py-1 pl-5 pr-2 transition-[box-shadow,background-color] ${
        selected ? 'bg-(--background-primary-subtle)' : 'hover:ring-inset-primary-hover'
      }`}
    >
      <button
        type='button'
        aria-label={`Apply ${style.name}`}
        onClick={onApply}
        className='absolute inset-0 cursor-pointer radius-10'
      />
      <div className='pointer-events-none relative flex min-w-0 items-center gap-2'>
        <span
          className={`t12-regular min-w-0 shrink overflow-hidden text-ellipsis whitespace-nowrap ${
            selected ? 'text-(--content-primary-default)' : 'text-(--content-neutral-strong)'
          }`}
          title={style.name}
        >
          {style.name}
        </span>
        <div
          className={`size-1 shrink-0 rounded-full ${
            selected ? 'bg-(--content-primary-default)' : 'bg-(--content-neutral-light)'
          }`}
        />
        <span
          className={`t12-regular shrink-0 ${
            selected ? 'text-(--content-primary-default)' : 'text-(--content-neutral-light)'
          }`}
        >
          {textStyleDescriptor(style)}
        </span>
      </div>
      <div className='relative z-10 size-6 shrink-0'>
        {selected && (
          <span className='absolute inset-0 flex items-center justify-center text-(--content-primary-default) group-hover/row:hidden'>
            <Check size={16} />
          </span>
        )}
        <button
          type='button'
          aria-label={`Edit ${style.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          className='flex size-6 cursor-pointer items-center justify-center rounded-lg text-(--content-neutral-medium) opacity-0 transition-[opacity,colors] hover:bg-(--background-neutral-medium) hover:text-(--content-neutral-strong) group-hover/row:opacity-100'
        >
          <Settings2 size={14} />
        </button>
      </div>
    </div>
  );
}
