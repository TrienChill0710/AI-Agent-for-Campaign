import clsx from 'clsx';
import type { ReactNode } from 'react';
import Text from '@/components/system/Text';

type StoryLayout = 'row' | 'column' | 'grid';
type StoryColumns = 2 | 3 | 4;

interface StoryProps {
  title: string;
  description?: string;
  layout?: StoryLayout;
  columns?: StoryColumns;
  children: ReactNode;
}

const GRID_COLUMNS: Record<StoryColumns, string> = {
  2: '@md:grid-cols-2',
  3: '@md:grid-cols-2 @2xl:grid-cols-3',
  4: '@md:grid-cols-2 @3xl:grid-cols-4',
};

const LAYOUT_CLASS: Record<StoryLayout, string> = {
  row: 'flex flex-wrap items-start gap-x-10 gap-y-8',
  column: 'flex flex-col items-stretch gap-8',
  grid: 'grid grid-cols-1 items-start gap-x-8 gap-y-8',
};

export function Story({ title, description, layout = 'row', columns = 3, children }: StoryProps) {
  return (
    <section className='@container overflow-clip rounded-xl border border-(--border-neutral-light)'>
      <header className='flex flex-col gap-1 border-b border-(--border-neutral-light) bg-(--background-common-surface) px-6 py-4'>
        <Text as='h3' size='16' weight='semibold'>
          {title}
        </Text>
        {description && (
          <Text as='p' size='14' color='muted'>
            {description}
          </Text>
        )}
      </header>
      <div
        data-story-preview
        className={clsx(
          'bg-(--system-preview-background) p-6',
          LAYOUT_CLASS[layout],
          layout === 'grid' && GRID_COLUMNS[columns],
        )}
      >
        {children}
      </div>
    </section>
  );
}

interface VariantProps {
  label: string;
  fill?: boolean;
  stack?: boolean;
  className?: string;
  children: ReactNode;
}

export function Variant({ label, fill = false, stack = false, className, children }: VariantProps) {
  return (
    <div
      data-story-variant
      className={clsx('flex min-w-0 flex-col gap-3', fill && 'w-full', className)}
    >
      <span className='t12-regular-mono text-(--content-neutral-medium)'>{label}</span>
      <div
        className={clsx(
          'flex min-w-0',
          stack ? 'flex-col items-start gap-3' : 'flex-wrap items-center gap-x-4 gap-y-3',
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function Readout({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className='t12-regular-mono inline-flex max-w-full items-baseline gap-2 rounded-lg border border-(--border-neutral-light) bg-(--background-common-surface) px-2 py-1 text-(--content-neutral-strong)'>
      <span className='shrink-0 text-(--content-neutral-medium)'>{label}</span>
      <span className='min-w-0 wrap-break-word'>{children}</span>
    </span>
  );
}
