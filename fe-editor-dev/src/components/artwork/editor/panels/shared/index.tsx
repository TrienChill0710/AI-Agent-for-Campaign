import { Minus, Plus } from 'lucide-react';
import type React from 'react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { Button } from 'react-aria-components';

export function Collapsible({
  collapsed,
  className,
  children,
}: {
  collapsed: boolean;
  className?: string;
  children: React.ReactNode;
}): React.ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  const animationRef = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!mounted.current) {
      mounted.current = true;
      el.style.height = collapsed ? '0px' : 'auto';
      return;
    }
    animationRef.current?.cancel();
    const startHeight = el.getBoundingClientRect().height;
    if (collapsed) {
      el.style.height = '0px';
      animationRef.current = el.animate([{ height: `${startHeight}px` }, { height: '0px' }], {
        duration: 200,
        easing: 'ease',
      });
      return;
    }
    el.style.height = 'auto';
    const endHeight = el.getBoundingClientRect().height;
    animationRef.current = el.animate(
      [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
      { duration: 200, easing: 'ease' },
    );
  }, [collapsed]);

  return (
    <div ref={ref} className={`overflow-hidden ${className ?? ''}`}>
      {children}
    </div>
  );
}

function getScrollParent(node: HTMLElement): HTMLElement | null {
  let parent = node.parentElement;
  while (parent) {
    const overflowY = getComputedStyle(parent).overflowY;
    if (overflowY === 'auto' || overflowY === 'scroll') return parent;
    parent = parent.parentElement;
  }
  return null;
}

export function SectionDivider(): React.ReactElement {
  return <div className='border-t border-(--border-neutral-light)' />;
}

export function ScrollFade({ visible }: { visible: boolean }): React.ReactElement {
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-(--background-common-surface) to-transparent transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}

export function PanelSection({
  title,
  subTitle,
  expanded = true,
  muteCollapsed = true,
  onCollapsedClick,
  action,
  children,
}: {
  title: React.ReactNode;
  subTitle?: string;
  expanded?: boolean;
  /** False keeps a collapsed title as dark as an open one. */
  muteCollapsed?: boolean;
  /** Lets a click anywhere on a collapsed header open it, as its + does. */
  onCollapsedClick?: () => void;
  action?: React.ReactNode;
  children?: React.ReactNode;
}): React.ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const prevExpanded = useRef(expanded);

  useEffect(() => {
    if (expanded && !prevExpanded.current) {
      requestAnimationFrame(() => {
        const el = sectionRef.current;
        const scrollParent = el && getScrollParent(el);
        if (!el || !scrollParent) return;
        const overflow =
          el.getBoundingClientRect().bottom + 20 - scrollParent.getBoundingClientRect().bottom;
        if (overflow > 0) {
          scrollParent.scrollBy({ top: overflow, behavior: 'smooth' });
        }
      });
    }
    prevExpanded.current = expanded;
  }, [expanded]);

  return (
    <section ref={sectionRef} className='flex flex-col gap-4 px-4'>
      <div
        className={`flex items-center justify-between gap-3 group ${!expanded && onCollapsedClick ? 'cursor-pointer' : ''}`}
        onClick={
          !expanded && onCollapsedClick
            ? (event) => {
                if (!(event.target as Element).closest('button')) onCollapsedClick();
              }
            : undefined
        }
      >
        <div
          className={`flex items-center gap-1 t12-semibold group-hover:text-(--content-neutral-medium) ${expanded || !muteCollapsed ? 'text-(--content-neutral-medium)' : 'text-(--content-neutral-light)'}`}
        >
          {title}
          {subTitle && <span className='t10-medium'>{subTitle}</span>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function ModeButton({
  children,
  selected,
  ariaLabel,
  className,
  onClick,
}: {
  children: React.ReactNode;
  selected: boolean;
  ariaLabel: string;
  className?: string;
  onClick?: () => void;
}): React.ReactElement {
  return (
    <Button
      type='button'
      aria-label={ariaLabel}
      aria-pressed={selected}
      onPress={onClick}
      className={`radius-10 flex h-8 flex-1 cursor-pointer items-center justify-center p-2 outline-none transition-colors ${className} ${
        selected
          ? 'bg-(--background-neutral-light) text-(--content-neutral-strong)'
          : 'bg-transparent text-(--content-neutral-medium) hover:bg-(--background-neutral-light) hover:text-(--content-neutral-strong)'
      }`}
    >
      {children}
    </Button>
  );
}

export function SectionToggleButton({
  expanded,
  muteCollapsed = true,
  label,
  onClick,
}: {
  expanded: boolean;
  /** False keeps the "+" as dark as the "−". */
  muteCollapsed?: boolean;
  label: string;
  onClick?: () => void;
}): React.ReactElement {
  return (
    <button
      type='button'
      aria-label={label}
      onClick={onClick}
      className={`flex cursor-pointer h-6 w-6 items-center justify-center rounded-lg transition-colors group-hover:text-(--content-neutral-medium) hover:bg-(--background-neutral-medium) hover:text-(--content-neutral-strong) ${expanded || !muteCollapsed ? 'text-(--content-neutral-medium)' : 'text-(--content-neutral-light)'}`}
    >
      {expanded ? <Minus size={16} /> : <Plus size={16} />}
    </button>
  );
}
