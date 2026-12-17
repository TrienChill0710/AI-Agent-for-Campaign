export const filterSelectProps = {
  className: 'min-w-28.5! w-full! md:w-auto! shrink-0 h-9',
  triggerClassName: 'min-w-0 w-auto! gap-2',
  startContentClassName: 'text-(--content-neutral-medium)',
  valueClassName: 'flex-none! overflow-visible! text-clip! text-(--content-neutral-medium)',
  placeholderClassName: 't12-medium text-(--content-neutral-medium)',
  chevronClassName: 'text-(--content-neutral-medium)',
} as const;

export const filterSelectValueClass =
  't12-medium whitespace-nowrap text-(--content-neutral-medium)';

export const selectionActionTriggerClass =
  'h-6! w-6! min-w-0! shrink-0 justify-center gap-0! rounded-lg! border-none! bg-transparent! p-1! text-(--content-neutral-medium) hover:bg-black/6!';

export const tableHeaderRowClass =
  'flex h-14 shrink-0 items-center justify-between gap-6 border-b border-(--border-neutral-light) bg-(--background-neutral-light) px-6 py-3';

export const tableHeaderCellClass = 't12-semibold text-(--content-neutral-medium)';

export const thumb48Class =
  'h-12 w-12 shrink-0 rounded-md border border-(--border-neutral-light) object-cover';
