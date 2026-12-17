'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import SearchField from '@/components/system/SearchField/SearchField';
import Text from '@/components/system/Text';
import { getSystemComponentHref, SYSTEM_COMPONENTS, SYSTEM_GROUPS } from './registry';

const normalize = (value: string) => value.toLowerCase().replace(/[\s-]/g, '');

export default function SystemSidebar() {
  const pathname = usePathname();
  const [query, setQuery] = useState('');
  const activeLinkRef = useRef<HTMLAnchorElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run when the active link changes
  useEffect(() => {
    activeLinkRef.current?.scrollIntoView({ block: 'center' });
  }, [pathname]);

  const groups = useMemo(() => {
    const keyword = normalize(query);
    return SYSTEM_GROUPS.map((group) => ({
      group,
      components: SYSTEM_COMPONENTS.filter(
        (component) =>
          component.group === group &&
          (!keyword ||
            normalize(component.name).includes(keyword) ||
            normalize(group).includes(keyword)),
      ),
    })).filter(({ components }) => components.length > 0);
  }, [query]);

  return (
    <aside className='flex h-full w-64 shrink-0 flex-col border-r border-(--border-neutral-light) bg-(--background-common-surface)'>
      <div className='shrink-0 border-b border-(--border-neutral-light) px-4 py-3'>
        <SearchField
          size='small'
          aria-label='Search components'
          placeholder='Search components'
          value={query}
          onChange={setQuery}
        />
      </div>
      <nav
        aria-label='System components'
        className='scrollbar-none flex min-h-0 grow flex-col gap-5 overflow-y-auto px-3 pt-4 pb-6'
      >
        {groups.length === 0 && (
          <Text as='p' size='14' color='muted' className='px-2 py-2'>
            No component matches “{query.trim()}”.
          </Text>
        )}
        {groups.map(({ group, components }) => (
          <div key={group} className='flex flex-col gap-1'>
            <Text as='p' size='12' weight='semibold' color='subtle' className='px-2 py-1 uppercase'>
              {group}
            </Text>
            <ul className='m-0 flex list-none flex-col gap-0.5 p-0'>
              {components.map((component) => {
                const href = getSystemComponentHref(component.slug);
                const isActive = pathname === href;
                return (
                  <li key={component.slug}>
                    <Link
                      ref={isActive ? activeLinkRef : undefined}
                      href={href}
                      aria-current={isActive ? 'page' : undefined}
                      className={clsx(
                        'block rounded-lg px-2 py-1.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-(--border-primary-default)',
                        isActive
                          ? 't14-semibold bg-(--background-primary-subtle) text-(--content-primary-default)'
                          : 't14-medium text-(--content-neutral-medium) hover:bg-(--background-neutral-light) hover:text-(--content-neutral-strong)',
                      )}
                    >
                      {component.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
