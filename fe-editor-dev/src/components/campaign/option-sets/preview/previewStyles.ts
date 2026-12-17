export const previewFieldClass =
  'flex w-full gap-2 rounded-lg border bg-(--background-common-inverse) transition-colors';

export const previewInputClass =
  'min-w-0 flex-1 bg-transparent text-(--content-neutral-strong) outline-none t12-regular placeholder:text-(--content-neutral-medium)';

export const previewFieldBorderClass = (isActive: boolean) =>
  isActive ? 'border-(--background-neutral-light-hover)' : 'border-(--border-neutral-light)';
