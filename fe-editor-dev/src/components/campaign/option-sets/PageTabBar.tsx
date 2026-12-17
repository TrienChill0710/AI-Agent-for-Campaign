'use client';

import classNames from 'classnames';
import Image from 'next/image';
import { Fragment, type FocusEvent, useCallback, useEffect, useRef, useState } from 'react';
import ChevronLeftIcon from '@/assets/icons/chevron-left-16.svg';
import ChevronRightIcon from '@/assets/icons/chevron-right-16.svg';
import IconButton from '@/components/system/IconButton/IconButton';
import { useEdgeArrowFocus } from '@/hooks/useEdgeArrowFocus';
import { getScrollBehavior, useScrollEdges } from '@/hooks/useScrollEdges';
import styles from './PageTabBar.module.css';
import type { OptionPageView } from './types';

const SCROLLABLE_PAGE_COUNT = 7;
const SCROLL_STEP = 256;
const FLARE_SIZE = 16;
const ARROW_SIZE = 40;

interface PageTabBarProps {
  pages: OptionPageView[];
  activeId: number | null;
  onSelect: (pageId: number) => void;
}

interface EdgeArrowProps {
  side: 'left' | 'right';
  isHidden: boolean;
  onPress: () => void;
  onFocus: () => void;
  onBlur: (event: FocusEvent) => void;
}

function EdgeArrow({ side, isHidden, onPress, onFocus, onBlur }: EdgeArrowProps) {
  const isLeft = side === 'left';
  const Chevron = isLeft ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <div
      data-hidden={isHidden}
      onFocus={onFocus}
      onBlur={onBlur}
      className={classNames(
        styles.edge,
        isLeft ? styles.edgeLeft : styles.edgeRight,
        'pointer-events-none absolute top-0 flex size-10 items-center justify-center',
        isLeft ? 'left-0' : 'right-0',
      )}
    >
      <IconButton
        size='24'
        aria-label={isLeft ? 'Scroll pages left' : 'Scroll pages right'}
        icon={<Chevron className='size-4 text-(--content-neutral-medium)' />}
        isDisabled={isHidden}
        onPress={onPress}
        className={classNames(styles.arrow, 'pointer-events-auto')}
      />
    </div>
  );
}

function Flare({ side, offset }: { side: 'left' | 'right'; offset: number }) {
  const isLeft = side === 'left';
  return (
    <svg
      width={FLARE_SIZE}
      height={12}
      viewBox='0 0 16 12'
      aria-hidden='true'
      style={{ left: offset }}
      className='absolute bottom-0 h-3 w-4 text-(--background-common-surface)'
    >
      <path
        d={isLeft ? 'M0 12C7.5 12 16 8.5 16 0V12H0Z' : 'M0 0C0 8.5 8.5 12 16 12H0V0Z'}
        fill='currentColor'
      />
    </svg>
  );
}

export default function PageTabBar({ pages, activeId, onSelect }: PageTabBarProps) {
  const scrollerRef = useRef<HTMLElement | null>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);
  const activeIndex = pages.findIndex((page) => page.id === activeId);
  const { atStart, atEnd, syncEdges } = useScrollEdges(scrollerRef);
  const [tabSpan, setTabSpan] = useState<{ start: number; end: number } | null>(null);
  const trackEdgeFocus = useEdgeArrowFocus(atStart, atEnd, () =>
    activeRef.current?.focus({ preventScroll: true }),
  );
  const hasArrows = pages.length > SCROLLABLE_PAGE_COUNT || !(atStart && atEnd);
  const hasArrowsRef = useRef(hasArrows);
  hasArrowsRef.current = hasArrows;

  const syncTabSpan = useCallback(() => {
    const scroller = scrollerRef.current;
    const tab = activeRef.current;
    const next = scroller && tab ? tab.offsetLeft - scroller.scrollLeft : null;
    const span = next == null || !tab ? null : { start: next, end: next + tab.offsetWidth };
    setTabSpan((prev) => (prev?.start === span?.start && prev?.end === span?.end ? prev : span));
  }, []);

  useEffect(() => {
    syncTabSpan();
  });

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const observer = new ResizeObserver(syncTabSpan);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [syncTabSpan]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const tab = activeRef.current;
    if (!scroller || !tab || activeIndex < 0) return;
    const inset = hasArrowsRef.current ? ARROW_SIZE : 0;
    const start = tab.offsetLeft;
    const end = start + tab.offsetWidth;
    if (start < scroller.scrollLeft + inset) {
      scroller.scrollTo({ left: start - inset, behavior: getScrollBehavior() });
    } else if (end > scroller.scrollLeft + scroller.clientWidth - inset) {
      scroller.scrollTo({
        left: end - scroller.clientWidth + inset,
        behavior: getScrollBehavior(),
      });
    }
  }, [activeIndex]);

  const scrollBy = (direction: 1 | -1) =>
    scrollerRef.current?.scrollBy({
      left: direction * SCROLL_STEP,
      behavior: getScrollBehavior(),
    });

  return (
    <div className='shrink-0'>
      <div className='relative flex h-10 w-full items-center bg-(--background-neutral-medium)'>
        <nav
          ref={scrollerRef}
          aria-label='Pages'
          onScroll={() => {
            syncEdges();
            syncTabSpan();
          }}
          className='scrollbar-none flex h-full min-w-0 flex-1 items-center overflow-x-auto'
        >
          {pages.map((page, index) => {
            const isActive = index === activeIndex;
            const hasDivider = index > 0 && !isActive && index - 1 !== activeIndex;
            return (
              <Fragment key={page.id}>
                {hasDivider && (
                  <span className='relative h-5 w-0 shrink-0' aria-hidden='true'>
                    <span className='absolute inset-y-0 -left-px w-px bg-(--border-neutral-medium)' />
                  </span>
                )}
                <button
                  ref={isActive ? activeRef : undefined}
                  type='button'
                  aria-pressed={isActive}
                  title={page.name}
                  onClick={() => onSelect(page.id)}
                  className={classNames(
                    'relative flex h-10 min-w-32 max-w-62.5 flex-1 shrink-0 cursor-pointer items-center gap-2 rounded-t-xl px-2.5 py-2 text-left outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--border-primary-default)',
                    isActive
                      ? 'bg-(--background-common-surface) text-(--content-neutral-strong)'
                      : 'text-(--content-neutral-medium)',
                  )}
                >
                  <span className='relative size-6 shrink-0 overflow-clip'>
                    {page.thumbnail && (
                      <Image
                        src={page.thumbnail}
                        alt=''
                        fill
                        unoptimized
                        sizes='24px'
                        className='object-cover'
                      />
                    )}
                  </span>
                  <span className='min-w-0 flex-1 truncate t12-medium'>{page.name}</span>
                </button>
              </Fragment>
            );
          })}
        </nav>
        {tabSpan && (
          <div className='pointer-events-none absolute inset-0 overflow-hidden' aria-hidden='true'>
            <Flare side='left' offset={tabSpan.start - FLARE_SIZE} />
            <Flare side='right' offset={tabSpan.end} />
          </div>
        )}
        {hasArrows && (
          <>
            <EdgeArrow
              side='left'
              isHidden={atStart}
              onPress={() => scrollBy(-1)}
              {...trackEdgeFocus('left')}
            />
            <EdgeArrow
              side='right'
              isHidden={atEnd}
              onPress={() => scrollBy(1)}
              {...trackEdgeFocus('right')}
            />
          </>
        )}
      </div>
      <div className='h-1 bg-(--background-common-surface)' />
    </div>
  );
}
