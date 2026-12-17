'use client';

import classNames from 'classnames';
import { ChevronDown } from 'lucide-react';
import { motion, useMotionValue, useTransform } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { SIDEBAR_SUB_ROW_HEIGHT } from '@/constants/sidebar.constant';
import ArrowChildIcon from '@/assets/icons/arrow-child-menu.svg';
import ArrowChildOneIcon from '@/assets/icons/arrow-child-menu-one.svg';
import { smoothstep } from '@/hooks/useSidebarMotion';
import type { SidebarItemInterface } from '@/interfaces/sidebar.interface';
import { isInsidePage } from '@/utils/sidebar.utils';
import { useSidebarProgress } from './SidebarMotionContext';

const ROW =
  'group flex h-10 items-center gap-3 rounded-xl p-1 text-left cursor-pointer transition-colors t14-semibold';

interface MenuItemProps extends SidebarItemInterface {
  collapsed?: boolean;
  onClick?: () => void;
}

export default function MenuItem({
  label,
  icon: Icon,
  href,
  sub,
  pattern,
  collapsed = false,
  onClick,
}: MenuItemProps) {
  const pathName = usePathname();

  const hasSub = sub && sub.length > 0;
  const defaultOpen = useMemo(() => {
    if (!pathName || !hasSub) return false;
    return sub?.some((s) => isInsidePage(pathName, s.pattern)) ?? false;
  }, [pathName, hasSub, sub]);

  const [open, setOpen] = useState<boolean>(defaultOpen);
  const isActive = !hasSub && isInsidePage(pathName, pattern);
  const subIsActive = sub?.some((s) => isInsidePage(pathName, s.pattern)) ?? false;
  const isHighlighted = isActive || (collapsed && subIsActive);
  const showSub = Boolean(hasSub && open && !collapsed);
  const sidebarProgress = useSidebarProgress();
  const openValue = useMotionValue(open ? 1 : 0);
  useEffect(() => openValue.jump(open ? 1 : 0), [open, openValue]);
  const subReveal = useTransform(
    [sidebarProgress, openValue],
    ([progress, isOpen]: number[]) => smoothstep(0.1, 0.95, progress) * isOpen,
  );
  const subHeight = useTransform(
    subReveal,
    (reveal) => reveal * SIDEBAR_SUB_ROW_HEIGHT * (sub?.length ?? 0),
  );
  const subOpacity = useTransform(subReveal, (reveal) => smoothstep(0.1, 0.62, reveal));

  let iconTone = 'text-(--content-neutral-medium)';
  if (isActive && !collapsed) {
    iconTone =
      'bg-(--background-common-surface) text-(--content-primary-default) shadow-(--effect-elevation-bottom-100)';
  } else if (isHighlighted) {
    iconTone = 'text-(--content-primary-default)';
  } else if (collapsed) {
    iconTone = 'text-(--content-neutral-medium) group-hover:text-(--content-primary-default)';
  }

  const rowClassName = classNames(ROW, 'w-full min-w-0 overflow-hidden', {
    'bg-(--background-primary-subtle)': isActive,
    'sidebar-sub-active': hasSub && subIsActive,
    'text-(--content-primary-default)': isHighlighted,
    'text-(--content-neutral-strong) hover:text-(--content-primary-default)': !isHighlighted,
    'hover:bg-(--background-neutral-light)': collapsed && !isHighlighted,
  });

  const rowContent = (
    <>
      <div
        className={classNames(
          'flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors',
          iconTone,
        )}
      >
        <Icon size={20} />
      </div>
      <span className='sidebar-label shrink-0 whitespace-nowrap'>{label}</span>
      {hasSub && (
        <span className='sidebar-label ml-auto mr-2 flex shrink-0'>
          <ChevronDown
            size={16}
            className={classNames(
              'text-(--content-neutral-medium) transition-transform duration-200',
              open && 'rotate-180',
            )}
          />
        </span>
      )}
    </>
  );

  return (
    <div className='relative select-none'>
      {hasSub && !collapsed ? (
        <button
          type='button'
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className={rowClassName}
        >
          {rowContent}
        </button>
      ) : onClick ? (
        <button
          type='button'
          onClick={onClick}
          title={collapsed ? label : undefined}
          className={rowClassName}
        >
          {rowContent}
        </button>
      ) : (
        <Link href={href ?? '#'} title={collapsed ? label : undefined} className={rowClassName}>
          {rowContent}
        </Link>
      )}

      {hasSub && (
        <motion.div
          inert={!showSub}
          className='overflow-hidden'
          style={{ height: subHeight, opacity: subOpacity }}
        >
          <div className='relative flex min-w-55 flex-col'>
            {sub.map((s, index) => (
              <Link
                key={s.label}
                href={s.href ?? '#'}
                className={classNames(
                  'relative flex h-10 items-center rounded-xl pl-12 pr-3 transition-colors t14-medium',
                  isInsidePage(pathName, s.pattern)
                    ? 'text-(--content-primary-default)'
                    : 'text-(--content-neutral-medium) hover:text-(--content-primary-default)',
                )}
              >
                {index === 0 ? (
                  <ArrowChildOneIcon className='absolute top-0 left-5 text-(--border-neutral-light)' />
                ) : (
                  <ArrowChildIcon className='absolute -top-7 left-5 text-(--border-neutral-light)' />
                )}
                <span className='whitespace-nowrap'>{s.label}</span>
              </Link>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
