import clsx from 'clsx';

interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export default function Divider({ orientation = 'horizontal', className }: DividerProps) {
  return (
    <div
      className={clsx(
        'bg-(--border-neutral-light) shrink-0',
        orientation === 'horizontal' ? 'h-px w-full' : 'w-px h-full',
        className,
      )}
    />
  );
}
