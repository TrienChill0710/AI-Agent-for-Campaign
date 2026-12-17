import type React from 'react';

export default function PersonalizeSection({
  className = 'gap-8',
  flushTop = false,
  children,
}: {
  className?: string;
  flushTop?: boolean;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <section className={`flex flex-col px-4 pb-5 ${flushTop ? '' : 'pt-5'} ${className}`}>
      {children}
    </section>
  );
}

export function PersonalizeTabBody({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return <div className='flex flex-col'>{children}</div>;
}
