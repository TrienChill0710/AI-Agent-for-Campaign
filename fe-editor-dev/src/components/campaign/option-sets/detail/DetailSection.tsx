import classNames from 'classnames';
import type { ReactNode } from 'react';

interface DetailSectionProps {
  title: string;
  titleGap?: 'gap-3' | 'gap-4' | 'gap-5';
  isLast?: boolean;
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

export default function DetailSection({
  title,
  titleGap = 'gap-5',
  isLast = false,
  action,
  footer,
  children,
}: DetailSectionProps) {
  return (
    <section
      className={classNames(
        'flex flex-col gap-4 p-4',
        !isLast && 'border-b border-(--border-neutral-light)',
      )}
    >
      <div className={`flex flex-col ${titleGap}`}>
        <div className='flex items-center justify-between'>
          <h4 className='text-(--content-neutral-strong) t12-semibold'>{title}</h4>
          {action}
        </div>
        {children}
      </div>
      {footer}
    </section>
  );
}
