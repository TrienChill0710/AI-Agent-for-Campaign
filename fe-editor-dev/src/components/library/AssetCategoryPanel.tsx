'use client';

import classNames from 'classnames';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { assetCategories } from '@/constants/assets.constant';
import { isInsidePage } from '@/utils/sidebar.utils';

export default function AssetCategoryPanel() {
  const pathname = usePathname();

  return (
    <nav
      aria-label='Asset categories'
      className='flex w-37.5 shrink-0 flex-col overflow-hidden rounded-2xl bg-(--background-common-surface)'
    >
      {assetCategories.map((group) => (
        <div key={group.title}>
          <p className='px-4 pt-5 pb-3 t10-medium uppercase text-(--content-neutral-medium)'>
            {group.title}
          </p>

          <div className='flex flex-col gap-1 px-2'>
            {group.items.map(({ label, icon: Icon, href }) => {
              const isActive = href !== '#' && isInsidePage(pathname, href);

              return (
                <Link
                  key={label}
                  href={href}
                  aria-current={isActive ? 'page' : undefined}
                  className={classNames(
                    'flex h-10 items-center gap-2 px-2 t12-medium transition-colors',
                    isActive
                      ? 'rounded-xl bg-(--background-neutral-light) text-(--content-neutral-strong)'
                      : 'rounded-lg text-(--content-neutral-strong) hover:bg-(--background-neutral-light)',
                  )}
                >
                  <Icon size={16} className='shrink-0 text-(--content-neutral-medium)' />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
