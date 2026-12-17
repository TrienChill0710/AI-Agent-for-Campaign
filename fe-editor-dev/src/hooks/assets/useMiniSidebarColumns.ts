'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { PANEL_MOTION } from '@/constants/assets.constant';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';

export const SIDEBAR_WIDTH_GAIN = 180;

const GRIDS = {
  card: {
    minVar: '',
    minFallback: 216,
    maxVar: '--asset-card-max-columns',
    maxFallback: 6,
    gap: 20,
  },
  item: {
    minVar: '--asset-item-min-width',
    minFallback: 152,
    maxVar: '--asset-item-max-columns',
    maxFallback: 6,
    gap: 20,
  },
  swatch: {
    minVar: '',
    minFallback: 121.5,
    maxVar: '--asset-swatch-max-columns',
    maxFallback: 6,
    gap: 16,
  },
} as const;

export type MiniSidebarGrid = keyof typeof GRIDS;

const cssNumber = (style: CSSStyleDeclaration, name: string, fallback: number) => {
  const value = name ? Number.parseFloat(style.getPropertyValue(name)) : Number.NaN;
  return Number.isFinite(value) ? value : fallback;
};

/** How many columns the grid has when the sidebar is open and the grid is `expandedWidth` wide. */
export function expandedColumnsFor(
  grid: HTMLElement,
  kind: MiniSidebarGrid,
  expandedWidth: number,
) {
  const spec = GRIDS[kind];
  const style = getComputedStyle(grid);
  const minWidth = cssNumber(style, spec.minVar, spec.minFallback);
  const maxColumns = cssNumber(style, spec.maxVar, spec.maxFallback);
  const track = Math.max(minWidth, (expandedWidth - (maxColumns - 1) * spec.gap) / maxColumns);
  return Math.max(1, Math.floor((expandedWidth + spec.gap) / (track + spec.gap)));
}

export function useMiniSidebarColumns(grid: HTMLElement | null, kind: MiniSidebarGrid) {
  const { isOnAssets, isCollapsed } = useSidebarCollapsed();
  const isMini = isOnAssets && isCollapsed;
  const [columns, setColumns] = useState<number | null>(null);

  useLayoutEffect(() => {
    if (!grid || !isMini) {
      setColumns(null);
      return;
    }
    const measure = () => {
      setColumns(expandedColumnsFor(grid, kind, grid.clientWidth - SIDEBAR_WIDTH_GAIN) + 1);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, [grid, isMini, kind]);

  useLayoutEffect(() => {
    if (!grid || !isMini) return;
    const next = expandedColumnsFor(grid, kind, grid.clientWidth - SIDEBAR_WIDTH_GAIN) + 1;
    setColumns((current) => (current === next ? current : next));
  });

  return columns === null ? undefined : `repeat(${columns}, minmax(0, 1fr))`;
}

/** The sidebar takes 250ms to slide; the grid is released a little after it has settled. */
const SIDEBAR_SLIDE_MS = 330;

interface FrozenGrid {
  width: number;
  columns: number;
}

/**
 * The sidebar slides over 250ms, so the grid beside it would resize every frame and
 * change its column count part-way through. Instead the grid takes its final width and
 * columns the moment the sidebar toggles, so the cards glide there in one move, the way
 * they do when the info panel opens, while the sidebar slides under it.
 */
export function useSidebarGridFreeze(grid: HTMLElement | null, kind: MiniSidebarGrid) {
  const { isOnAssets, isCollapsed } = useSidebarCollapsed();
  const [frozen, setFrozen] = useState<FrozenGrid | null>(null);
  const previous = useRef(isCollapsed);
  const frozenWidth = useRef<number | null>(null);
  const release = useRef<number | undefined>(undefined);

  useLayoutEffect(() => {
    if (previous.current === isCollapsed) return;
    previous.current = isCollapsed;
    if (!grid || !isOnAssets) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const base = frozenWidth.current ?? grid.clientWidth;
    const width = base + (isCollapsed ? SIDEBAR_WIDTH_GAIN : -SIDEBAR_WIDTH_GAIN);
    const expandedWidth = isCollapsed ? width - SIDEBAR_WIDTH_GAIN : width;
    const expanded = expandedColumnsFor(grid, kind, expandedWidth);
    frozenWidth.current = width;
    setFrozen({ width, columns: isCollapsed ? expanded + 1 : expanded });

    const scroller = grid.closest<HTMLElement>('.asset-grid-scope');
    if (scroller) scroller.style.overflowX = 'hidden';
    window.clearTimeout(release.current);
    release.current = window.setTimeout(
      () => {
        frozenWidth.current = null;
        setFrozen(null);
        if (scroller) scroller.style.overflowX = '';
      },
      Math.max(SIDEBAR_SLIDE_MS, PANEL_MOTION.duration + 40),
    );
  }, [grid, isCollapsed, isOnAssets, kind]);

  useLayoutEffect(() => () => window.clearTimeout(release.current), []);

  return frozen;
}
