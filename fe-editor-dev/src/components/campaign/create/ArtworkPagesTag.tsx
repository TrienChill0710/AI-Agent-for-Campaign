'use client';

import Image from 'next/image';
import {
  type FocusEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import Popover from '@/components/system/Popover/Popover';
import type { SelectionItemPage } from '@/types/campaign.types';
import PageTileStrip from '../shared/PageTileStrip';
import styles from './ArtworkPagesTag.module.css';

interface ArtworkPagesTagProps {
  title: string;
  pages: SelectionItemPage[];
}

const MAX_PREVIEW_THUMBS = 3;
const HOVER_CLOSE_DELAY_MS = 150;

let activeClose: (() => void) | null = null;

function claimActive(close: () => void) {
  if (activeClose && activeClose !== close) activeClose();
  activeClose = close;
}

function releaseActive(close: () => void) {
  if (activeClose === close) activeClose = null;
}

function getPreviewThumbCount(pageCount: number) {
  return pageCount > MAX_PREVIEW_THUMBS ? MAX_PREVIEW_THUMBS - 1 : pageCount;
}

export default function ArtworkPagesTag({ title, pages }: ArtworkPagesTagProps) {
  const popupId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLUListElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const closeTimerRef = useRef<number | null>(null);

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current != null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  }, []);

  const hide = useCallback(() => {
    cancelClose();
    setIsOpen(false);
  }, [cancelClose]);

  const show = useCallback(() => {
    cancelClose();
    setIsOpen(true);
  }, [cancelClose]);

  const hideSoon = useCallback(() => {
    cancelClose();
    closeTimerRef.current = window.setTimeout(hide, HOVER_CLOSE_DELAY_MS);
  }, [cancelClose, hide]);

  useEffect(() => cancelClose, [cancelClose]);

  useEffect(() => {
    if (!isOpen) return;
    claimActive(hide);
    return () => releaseActive(hide);
  }, [isOpen, hide]);

  useEffect(() => {
    if (!isOpen) return;
    const isInside = (node: Node | null) =>
      Boolean(node && (triggerRef.current?.contains(node) || popupRef.current?.contains(node)));
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const hadFocus = isInside(document.activeElement);
      hide();
      event.stopPropagation();
      event.preventDefault();
      if (hadFocus) triggerRef.current?.focus();
    };
    const handlePointerDown = (event: globalThis.PointerEvent) => {
      if (!isInside(event.target as Node)) hide();
    };
    window.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [isOpen, hide]);

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Tab' && !event.shiftKey && isOpen && scrollerRef.current) {
      event.preventDefault();
      scrollerRef.current.focus();
    }
  };

  const handleBlur = (event: FocusEvent) => {
    const next = event.relatedTarget as Node | null;
    if (!next || popupRef.current?.contains(next) || triggerRef.current?.contains(next)) return;
    hide();
  };

  const boundary = useMemo(
    () => (isOpen ? triggerRef.current?.closest<HTMLElement>('[role="dialog"]') : null),
    [isOpen],
  );

  const previewCount = getPreviewThumbCount(pages.length);
  const moreCount = pages.length - previewCount;

  return (
    <>
      <button
        ref={triggerRef}
        type='button'
        aria-label={`View the ${pages.length} pages of ${title}`}
        aria-expanded={isOpen}
        aria-controls={isOpen ? popupId : undefined}
        className='flex shrink-0 cursor-default items-center rounded-full border-none bg-transparent p-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border-primary-default)'
        onClick={show}
        onPointerEnter={(event) => event.pointerType === 'mouse' && show()}
        onPointerLeave={(event) => event.pointerType === 'mouse' && hideSoon()}
        onBlur={handleBlur}
        onKeyDown={handleTriggerKeyDown}
      >
        {pages.slice(0, previewCount).map((page) => (
          <span key={page.id} className={styles.slot}>
            <span className={styles.thumb}>
              {page.thumbnail ? (
                <Image
                  src={page.thumbnail}
                  alt=''
                  fill
                  unoptimized
                  sizes='28px'
                  className='object-cover'
                />
              ) : null}
            </span>
          </span>
        ))}
        {moreCount > 0 ? (
          <span className={styles.slot}>
            <span className={styles.thumb}>
              <span className='t10-medium text-(--content-neutral-light)'>+{moreCount}</span>
            </span>
          </span>
        ) : null}
      </button>
      <Popover
        triggerRef={triggerRef}
        isOpen={isOpen}
        onOpenChange={(open) => (open ? show() : hide())}
        isNonModal
        placement='bottom'
        offset={8}
        boundaryElement={boundary ?? undefined}
        containerPadding={12}
        className={styles.popover}
      >
        <section
          ref={popupRef}
          id={popupId}
          aria-label='Pages of artwork'
          className='flex w-82 flex-col gap-3 p-3'
          onBlur={handleBlur}
          onPointerEnter={cancelClose}
          onPointerLeave={(event) => event.pointerType === 'mouse' && hideSoon()}
        >
          <p className='m-0 t14-semibold text-(--content-others-inverse)'>Pages of artwork</p>
          <PageTileStrip pages={pages} scrollerRef={scrollerRef} />
          <p className='m-0 t12-regular text-(--content-others-inverse)/70'>
            Pages are created for each part of your product that needs its own print file.
          </p>
        </section>
      </Popover>
    </>
  );
}
