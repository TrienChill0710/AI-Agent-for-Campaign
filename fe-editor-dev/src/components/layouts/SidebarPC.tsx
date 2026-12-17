'use client';

import classNames from 'classnames';
import { PanelLeftClose, PanelLeftOpen, Plus } from 'lucide-react';
import { type MotionValue, motion, useTransform } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import BrandSymbol from '@/assets/images/brand-symbol.svg';
import BrandWordmark from '@/assets/images/brand-wordmark.svg';
import {
  mainMenu,
  SIDEBAR_FOOTER_ITEM_PITCH,
  SIDEBAR_FOOTER_ITEM_SIZE,
  utilityMenu,
} from '@/constants/sidebar.constant';
import { usePlatformApps } from '@/hooks/usePlatformApps';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { useSidebarMotion } from '@/hooks/useSidebarMotion';
import { isFullscreenPage } from '@/utils/router.util';
import MenuItem from '../sidebar/MenuItem';
import { SidebarMotionContext } from '../sidebar/SidebarMotionContext';
import PlatformAppMenuItem from '../sidebar/PlatformAppMenuItem';

const UTILITY_CONTROL =
  'flex size-9 shrink-0 items-center justify-center rounded-full text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-light) hover:text-(--content-primary-default) cursor-pointer';

function FooterItem({
  index,
  count,
  progress,
  children,
}: {
  index: number;
  count: number;
  progress: MotionValue<number>;
  children: ReactNode;
}) {
  const x = useTransform(progress, (p) => index * SIDEBAR_FOOTER_ITEM_PITCH * p + 2 * (1 - p));
  const y = useTransform(
    progress,
    (p) => -(count - 1 - index) * SIDEBAR_FOOTER_ITEM_PITCH * (1 - p),
  );
  return (
    <motion.div className='absolute bottom-0 left-0' style={{ x, y }}>
      {children}
    </motion.div>
  );
}

export const SidebarPC = () => {
  const pathname = usePathname();
  const { isCollapsed: collapsed, toggle } = useSidebarCollapsed();
  const platformApps = usePlatformApps();
  const motionState = useSidebarMotion(collapsed);
  const footerCount = utilityMenu.length + 1;
  const footerHeight = useTransform(
    motionState.progress,
    (p) => SIDEBAR_FOOTER_ITEM_SIZE + (footerCount - 1) * SIDEBAR_FOOTER_ITEM_PITCH * (1 - p),
  );

  const toggleCollapsed = () => {
    motionState.markUserToggle();
    toggle();
  };

  if (isFullscreenPage(pathname)) {
    return null;
  }

  const footerItems = [
    ...utilityMenu.map(({ label, icon: Icon, href }) => (
      <Link key={label} href={href} aria-label={label} title={label} className={UTILITY_CONTROL}>
        <Icon size={20} />
      </Link>
    )),
    <button
      key='toggle'
      type='button'
      onClick={toggleCollapsed}
      aria-expanded={!collapsed}
      aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      className={classNames(UTILITY_CONTROL, 'relative')}
    >
      <PanelLeftClose size={20} className='sidebar-brand absolute inset-2' />
      <PanelLeftOpen size={20} className='sidebar-mini absolute inset-2' />
    </button>,
  ];

  return (
    <motion.div
      style={motionState.style}
      className='h-screen shrink-0 overflow-hidden bg-(--background-common-surface) border-r border-(--border-neutral-light) flex flex-col justify-between p-5 sticky top-0'
      onClick={(event) => {
        if (!collapsed) return;
        if ((event.target as HTMLElement).closest('a, button, input, [role="button"]')) return;
        toggleCollapsed();
      }}
    >
      <div className='flex min-w-0 flex-col gap-6'>
        <div className='relative h-12 shrink-0'>
          <BrandWordmark
            aria-hidden
            className='sidebar-wordmark pointer-events-none absolute top-0 left-0 h-12 w-55 max-w-none text-(--content-neutral-strong)'
          />
          <BrandSymbol
            aria-hidden
            className='pointer-events-none absolute top-0 left-0 h-12 w-10 text-(--content-neutral-strong)'
          />
          <span className='sr-only'>MakeIt</span>
        </div>

        <button
          type='button'
          aria-label='Create'
          title={collapsed ? 'Create' : undefined}
          className='create-blossom flex h-10 w-full min-w-0 shrink-0 cursor-pointer items-center justify-center'
        >
          <span className='sidebar-create-label whitespace-nowrap t14-bold'>Create</span>
          <span className='sidebar-mini pointer-events-none absolute inset-y-0 left-0 flex w-9 items-center justify-center'>
            <Plus size={20} />
          </span>
        </button>

        <SidebarMotionContext value={motionState.progress}>
          <nav className='flex flex-col gap-2'>
            {mainMenu.map((item) => (
              <MenuItem key={item.label} collapsed={collapsed} {...item} />
            ))}
            {platformApps.map((app) => (
              <PlatformAppMenuItem key={app.id} app={app} collapsed={collapsed} />
            ))}
          </nav>
        </SidebarMotionContext>
      </div>

      <motion.div className='relative shrink-0' style={{ height: footerHeight }}>
        {footerItems.map((item, index) => (
          <FooterItem
            key={item.key}
            index={index}
            count={footerCount}
            progress={motionState.progress}
          >
            {item}
          </FooterItem>
        ))}
      </motion.div>
    </motion.div>
  );
};
