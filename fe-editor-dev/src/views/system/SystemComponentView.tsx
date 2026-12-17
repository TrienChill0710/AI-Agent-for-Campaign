'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import Text from '@/components/system/Text';
import { getSystemComponentHref, SYSTEM_COMPONENTS, type SystemComponentMeta } from './registry';
import { SYSTEM_STORIES } from './stories';

const PAGER_LINK =
  'flex min-w-0 items-center gap-2 rounded-lg px-3 py-2 t14-medium text-(--content-neutral-medium) outline-none transition-colors hover:bg-(--background-neutral-light) hover:text-(--content-neutral-strong) focus-visible:ring-2 focus-visible:ring-(--border-primary-default)';

export default function SystemComponentView({ component }: { component: SystemComponentMeta }) {
  const Stories = SYSTEM_STORIES[component.slug];
  const index = SYSTEM_COMPONENTS.findIndex((item) => item.slug === component.slug);
  const previous = SYSTEM_COMPONENTS[index - 1];
  const next = SYSTEM_COMPONENTS[index + 1];

  return (
    <article className='mx-auto flex w-full max-w-240 flex-col gap-8 px-8 py-8'>
      <header className='flex flex-col gap-3'>
        <Text size='12' weight='semibold' color='primary' className='uppercase'>
          {component.group}
        </Text>
        <Text as='h2' size='30' weight='semibold'>
          {component.name}
        </Text>
        <Text as='p' size='16' color='muted'>
          {component.description}
        </Text>
        <code className='t12-regular-mono self-start rounded-lg bg-(--background-neutral-light) px-3 py-2 text-(--content-neutral-strong)'>
          {component.importStatement}
        </code>
      </header>

      <div className='flex flex-col gap-6'>
        {Stories ? (
          <Stories />
        ) : (
          <Text as='p' size='14' color='muted'>
            No stories have been written for this component yet.
          </Text>
        )}
      </div>

      <nav
        aria-label='Component pagination'
        className='flex items-center justify-between gap-4 border-t border-(--border-neutral-light) pt-4'
      >
        {previous ? (
          <Link href={getSystemComponentHref(previous.slug)} className={`${PAGER_LINK} -ml-3`}>
            <ArrowLeft size={16} aria-hidden />
            <span className='truncate'>{previous.name}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={getSystemComponentHref(next.slug)} className={`${PAGER_LINK} -mr-3`}>
            <span className='truncate'>{next.name}</span>
            <ArrowRight size={16} aria-hidden />
          </Link>
        )}
      </nav>
    </article>
  );
}
