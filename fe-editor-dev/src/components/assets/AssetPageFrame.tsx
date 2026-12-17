'use client';

import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { PANEL_MOTION } from '@/constants/assets.constant';
import AssetDropOverlay from '@/components/assets/AssetDropOverlay';
import AssetCategoryPanel from '@/components/library/AssetCategoryPanel';
import type { CollectionFileDrop } from '@/hooks/assets/useCollectionFileDrop';
import Breadcrumbs, { BreadcrumbItem } from '@/components/system/Breadcrumbs/Breadcrumbs';
import { Button as RACButton, type ButtonProps as RACButtonProps } from 'react-aria-components';
import Button, { type ButtonProps } from '@/components/system/Button/Button';

export interface AssetBreadcrumb {
  label: ReactNode;
  href?: string;
}

interface AssetPageFrameProps {
  breadcrumbs: AssetBreadcrumb[];
  title?: string;
  search: ReactNode;
  sort: ReactNode;
  view?: ReactNode;
  actions?: ReactNode;
  isActionsDisabled?: boolean;
  headerGapClassName?: string;
  beforeScroll?: ReactNode;
  scrollClassName?: string;
  footer?: ReactNode;
  aside?: ReactNode;
  /** Files dragged over the grid upload into the card under them, or into the library. */
  drop?: CollectionFileDrop;
  children: ReactNode;
}

const trailTitle = (breadcrumbs: AssetBreadcrumb[]) =>
  breadcrumbs
    .map((crumb) => crumb.label)
    .filter((label): label is string => typeof label === 'string' && label !== '')
    .join(' › ');

function useSearchDensityOf(toolbar: RefObject<HTMLElement | null>) {
  const [density, setDensity] = useState<SearchDensity>('full');

  useLayoutEffect(() => {
    const element = toolbar.current;
    if (!element || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(([entry]) =>
      setDensity(searchDensity(entry.contentRect.width)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [toolbar]);

  return density;
}

function useHasWrapped(
  lead: RefObject<HTMLElement | null>,
  wrapper: RefObject<HTMLElement | null>,
) {
  const [hasWrapped, setHasWrapped] = useState(false);

  useLayoutEffect(() => {
    const first = lead.current;
    const second = wrapper.current;
    if (!first?.parentElement || !second || typeof ResizeObserver === 'undefined') return;

    const check = () => setHasWrapped(second.offsetTop >= first.offsetTop + first.offsetHeight);
    const observer = new ResizeObserver(check);
    observer.observe(first.parentElement);
    observer.observe(first);
    check();
    return () => observer.disconnect();
  }, [lead, wrapper]);

  return hasWrapped;
}

export default function AssetPageFrame({
  breadcrumbs,
  title,
  search,
  sort,
  view,
  actions,
  isActionsDisabled = false,
  headerGapClassName = 'gap-4',
  beforeScroll,
  scrollClassName = 'px-3 pb-16',
  footer,
  aside,
  drop,
  children,
}: AssetPageFrameProps) {
  const router = useRouter();
  const leadRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const hasWrapped = useHasWrapped(leadRef, actionsRef);
  const density = useSearchDensityOf(toolbarRef);
  const panel = useClosingPanel(aside);

  return (
    <div className='relative flex h-full gap-2 bg-(--background-common-canvas) px-5 pb-4'>
      <AssetCategoryPanel />

      <div className='relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-(--background-common-surface)'>
        <div className={`flex shrink-0 flex-col ${headerGapClassName} px-6 py-5`}>
          <h1 className='sr-only'>{title ?? trailTitle(breadcrumbs)}</h1>
          <Breadcrumbs className='[&_a]:t12-semibold! [&_span]:t12-semibold!'>
            {breadcrumbs.map((crumb, index) => (
              <BreadcrumbItem
                key={index}
                href={crumb.href}
                onClick={(event) => {
                  const { href } = crumb;
                  if (!href || event.button !== 0 || event.metaKey || event.ctrlKey) return;
                  if (event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  router.push(href);
                }}
              >
                {crumb.label}
              </BreadcrumbItem>
            ))}
          </Breadcrumbs>

          <div ref={toolbarRef} className='@container/toolbar'>
            <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-3 ${ONE_LINE}`}>
              <div
                ref={leadRef}
                className={`flex min-w-0 flex-[1_1_auto] flex-wrap items-center gap-x-4 gap-y-3 ${ONE_LINE}`}
              >
                <div
                  className={`flex w-40 min-w-40 grow *:max-w-full *:min-w-full @max-[640px]/toolbar:w-32 @max-[640px]/toolbar:max-w-40 @max-[640px]/toolbar:min-w-0 ${hasWrapped ? '' : 'max-w-64'}`}
                >
                  <SearchDensityContext.Provider value={density}>
                    {search}
                  </SearchDensityContext.Provider>
                </div>
                <div className={`flex shrink-0 items-center gap-4 ${hasWrapped ? 'ml-auto' : ''}`}>
                  {sort}
                  {view}
                </div>
              </div>

              <div
                ref={actionsRef}
                className={`ml-auto flex shrink-0 ${isActionsDisabled ? 'cursor-not-allowed' : ''}`}
              >
                <div
                  inert={isActionsDisabled}
                  className={`flex items-center gap-2.5 ${isActionsDisabled ? 'opacity-50' : ''}`}
                >
                  {actions}
                </div>
              </div>
            </div>
          </div>
        </div>

        {beforeScroll}

        {drop ? (
          <div className='relative flex min-h-0 flex-1 flex-col'>
            <div
              {...drop.bind}
              className={`asset-grid-scope min-h-0 flex-1 overflow-y-auto rounded-2xl data-drop-grid:bg-(--background-primary-subtle)/50 ${scrollClassName}`}
              data-panel-open={aside ? '' : undefined}
            >
              {children}
            </div>
            <AssetDropOverlay drop={drop} />
          </div>
        ) : (
          <div
            className={`asset-grid-scope min-h-0 flex-1 overflow-y-auto ${scrollClassName}`}
            data-panel-open={aside ? '' : undefined}
          >
            {children}
          </div>
        )}

        {footer}
      </div>

      {panel.node && (
        <div
          className={
            panel.isClosing
              ? 'animate-panel-close pointer-events-none absolute top-0 right-5 bottom-4 flex'
              : 'animate-panel-open flex shrink-0'
          }
          aria-hidden={panel.isClosing || undefined}
        >
          {panel.node}
        </div>
      )}
    </div>
  );
}

type AssetButtonProps = Omit<ButtonProps, 'variant' | 'color' | 'size' | 'icon' | 'className'>;

const GHOST_BUTTON = [
  'inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5',
  't12-medium text-(--content-neutral-strong) transition-colors outline-none',
  'data-hovered:bg-(--background-neutral-light-hover)',
  'data-pressed:bg-(--background-neutral-light-press)',
  'data-disabled:cursor-not-allowed data-disabled:bg-(--background-common-disable) data-disabled:text-(--content-others-disable)',
  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--border-primary-default)',
].join(' ');

const ONE_LINE = '@min-[420px]/toolbar:@max-[640px]/toolbar:flex-nowrap';

export type SearchDensity = 'full' | 'medium' | 'short';

const SearchDensityContext = createContext<SearchDensity>('full');

export const useSearchDensity = () => useContext(SearchDensityContext);

const searchDensity = (width: number): SearchDensity =>
  width <= 560 ? 'short' : width <= 700 ? 'medium' : 'full';

export const TOOLBAR_LABEL = '@max-[640px]/toolbar:sr-only';

export const TOOLBAR_ICON_ONLY = '@max-[640px]/toolbar:gap-0!';

interface AssetToolbarButtonProps extends Omit<RACButtonProps, 'className' | 'children'> {
  iconElement?: ReactNode;
  children?: ReactNode;
}

export function AssetToolbarButton({ iconElement, children, ...props }: AssetToolbarButtonProps) {
  return (
    <RACButton {...props} className={GHOST_BUTTON}>
      {iconElement && (
        <span className='flex size-4 items-center justify-center' aria-hidden='true'>
          {iconElement}
        </span>
      )}
      {children && <span className={TOOLBAR_LABEL}>{children}</span>}
    </RACButton>
  );
}

export function AssetAddButton(props: Omit<AssetButtonProps, 'iconElement' | 'children'>) {
  return (
    <Button
      variant='fill'
      color='neutral'
      size='small'
      icon='left'
      iconElement={<Plus size={16} />}
      className={`h-9! ${TOOLBAR_ICON_ONLY}`}
      {...props}
    >
      <span className={TOOLBAR_LABEL}>Add</span>
    </Button>
  );
}

function useClosingPanel(aside: ReactNode) {
  const last = useRef<ReactNode>(aside);
  if (aside) last.current = aside;

  const [wasOpen, setWasOpen] = useState(Boolean(aside));
  const [isClosing, setIsClosing] = useState(false);
  if (wasOpen !== Boolean(aside)) {
    setWasOpen(Boolean(aside));
    setIsClosing(!aside);
  }

  useEffect(() => {
    if (!isClosing) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setIsClosing(false), reduced ? 0 : PANEL_MOTION.duration);
    return () => window.clearTimeout(timer);
  }, [isClosing]);

  return {
    node: aside || (isClosing ? last.current : null),
    isClosing: !aside && isClosing,
  };
}
