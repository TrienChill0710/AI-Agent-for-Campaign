'use client';

import classNames from 'classnames';
import Image from 'next/image';
import { type FocusEventHandler, type Ref, useEffect, useRef } from 'react';
import ChevronLeftIcon from '@/assets/icons/chevron-left-16.svg';
import ChevronRightIcon from '@/assets/icons/chevron-right-16.svg';
import IconButton from '@/components/system/IconButton/IconButton';
import { useEdgeArrowFocus } from '@/hooks/useEdgeArrowFocus';
import { getScrollBehavior, useScrollEdges } from '@/hooks/useScrollEdges';
import styles from './PageTileStrip.module.css';

export interface PageTileStripItem {
  id: string | number;
  name: string;
  thumbnail?: string;
}

interface PageTileStripProps {
  pages: PageTileStripItem[];
  selectedId?: string | number | null;
  disabledIds?: ReadonlySet<string | number>;
  onSelect?: (page: PageTileStripItem) => void;
  scrollerRef?: Ref<HTMLUListElement>;
  className?: string;
  variant?: 'popup' | 'panel';
  autoFocus?: boolean;
}

const SCROLL_STEP = 208;

const tileClass =
  'flex w-24 cursor-default flex-col gap-2 rounded-lg border-none bg-(--background-neutral-light) p-2 text-left';

interface EdgeArrowProps {
  side: 'left' | 'right';
  variant: 'popup' | 'panel';
  isHidden: boolean;
  onPress: () => void;
  focusProps: { onFocus: FocusEventHandler; onBlur: FocusEventHandler };
}

function EdgeArrow({ side, variant, isHidden, onPress, focusProps }: EdgeArrowProps) {
  const isLeft = side === 'left';
  const isPanel = variant === 'panel';
  return (
    <div
      data-hidden={isHidden}
      onFocus={focusProps.onFocus}
      onBlur={focusProps.onBlur}
      className={classNames(
        styles.edge,
        isPanel
          ? classNames(styles.panelEdge, isLeft ? styles.panelEdgeLeft : styles.panelEdgeRight)
          : classNames(
              'pointer-events-none absolute top-0 h-full w-10 from-(--background-neutral-light) to-transparent',
              isLeft
                ? 'left-0 bg-linear-to-r from-[29.154%] to-[105.6%]'
                : 'right-0 bg-linear-to-l from-[24.795%] to-[86.698%]',
            ),
      )}
    >
      <IconButton
        size='24'
        aria-label={isLeft ? 'Scroll pages left' : 'Scroll pages right'}
        icon={
          isLeft ? (
            <ChevronLeftIcon className='size-4 text-(--content-neutral-medium)' />
          ) : (
            <ChevronRightIcon className='size-4 text-(--content-neutral-medium)' />
          )
        }
        isDisabled={isHidden}
        onPress={onPress}
        className={classNames(
          styles.arrow,
          isPanel && styles.panelArrow,
          'pointer-events-auto absolute top-1/2 -translate-y-1/2',
          isLeft ? (isPanel ? 'left-0' : 'left-1') : isPanel ? 'right-0' : 'right-1',
        )}
      />
    </div>
  );
}

export default function PageTileStrip({
  pages,
  selectedId = null,
  disabledIds,
  onSelect,
  scrollerRef,
  className,
  variant = 'popup',
  autoFocus = false,
}: PageTileStripProps) {
  const isPanel = variant === 'panel';
  const innerRef = useRef<HTMLUListElement | null>(null);
  const firstEnabledRef = useRef<HTMLButtonElement | null>(null);
  const { atStart, atEnd, syncEdges } = useScrollEdges(innerRef);

  useEffect(() => {
    if (autoFocus) (firstEnabledRef.current ?? innerRef.current)?.focus();
  }, [autoFocus]);

  const trackEdgeFocus = useEdgeArrowFocus(atStart, atEnd, () =>
    innerRef.current?.focus({ preventScroll: true }),
  );

  const setRefs = (node: HTMLUListElement | null) => {
    innerRef.current = node;
    if (typeof scrollerRef === 'function') scrollerRef(node);
    else if (scrollerRef) scrollerRef.current = node;
  };

  const scrollBy = (direction: 1 | -1) =>
    innerRef.current?.scrollBy({ left: direction * SCROLL_STEP, behavior: getScrollBehavior() });

  const firstEnabledId = pages.find((page) => !disabledIds?.has(page.id))?.id;

  return (
    <div
      className={classNames(
        'relative flex justify-center',
        isPanel ? 'w-fit p-2' : 'w-full rounded-lg',
        className,
      )}
    >
      <ul
        ref={setRefs}
        onScroll={syncEdges}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users must be able to focus and scroll the overflow strip
        tabIndex={0}
        aria-label='Pages'
        className={classNames(
          'scrollbar-none m-0 flex list-none gap-2 overflow-x-auto rounded-lg p-0 outline-none focus-visible:outline-2 focus-visible:outline-(--border-primary-default)',
          isPanel ? 'max-w-75' : 'max-w-full',
        )}
      >
        {pages.map((page) => {
          const isDisabled = disabledIds?.has(page.id) ?? false;
          const isSelected = selectedId === page.id;
          const thumbnail = page.thumbnail ? (
            <Image
              src={page.thumbnail}
              alt=''
              fill
              unoptimized
              sizes={isPanel ? '62px' : '64px'}
              className='object-contain'
            />
          ) : null;
          const content = isPanel ? (
            <div className='relative size-full'>{thumbnail}</div>
          ) : (
            <>
              <div className='flex size-20 items-center justify-center rounded-lg bg-(--background-common-surface) p-2 shadow-(--shadow-option-preview)'>
                <div className='relative size-16'>{thumbnail}</div>
              </div>
              <span className='w-20 truncate text-center t12-medium text-(--content-neutral-medium)'>
                {page.name}
              </span>
            </>
          );
          const stateClass = isPanel
            ? classNames(
                'box-border flex size-18 cursor-default items-center justify-center rounded-lg border border-solid bg-(--background-common-surface) p-1',
                isSelected
                  ? 'border-(--border-neutral-light-selected)'
                  : 'border-(--border-neutral-light)',
                isDisabled && 'opacity-50',
              )
            : classNames(
                tileClass,
                isSelected && 'outline-2 -outline-offset-2 outline-(--border-primary-default)',
                isDisabled && 'opacity-50',
              );
          return (
            <li key={page.id} className='shrink-0'>
              {onSelect ? (
                <button
                  ref={page.id === firstEnabledId ? firstEnabledRef : undefined}
                  type='button'
                  disabled={isDisabled}
                  aria-pressed={isSelected}
                  aria-label={isPanel ? page.name : undefined}
                  title={isPanel ? page.name : undefined}
                  className={classNames(
                    stateClass,
                    !isDisabled && 'cursor-pointer',
                    isPanel &&
                      'outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--border-primary-default)',
                  )}
                  onClick={() => onSelect(page)}
                >
                  {content}
                </button>
              ) : (
                <div className={stateClass}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
      <EdgeArrow
        side='left'
        variant={variant}
        isHidden={atStart}
        focusProps={trackEdgeFocus('left')}
        onPress={() => scrollBy(-1)}
      />
      <EdgeArrow
        side='right'
        variant={variant}
        isHidden={atEnd}
        focusProps={trackEdgeFocus('right')}
        onPress={() => scrollBy(1)}
      />
    </div>
  );
}
