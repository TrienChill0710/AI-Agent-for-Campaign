'use client';

import { type ReactNode, useState } from 'react';
import { assetGridColumns, assetItemGridColumns } from '@/constants/assets.constant';
import { useGridFlip } from '@/hooks/assets/useGridFlip';
import { useMiniSidebarColumns, useSidebarGridFreeze } from '@/hooks/assets/useMiniSidebarColumns';

const COLUMNS = {
  /** Folders and collections: up to six across. */
  card: assetGridColumns,
  /** Items: five across at 1440. */
  item: assetItemGridColumns,
} as const;

interface AssetGridProps {
  columns?: keyof typeof COLUMNS;
  children: ReactNode;
}

/** Figma's card-list: 20px between columns and 8px between rows, on every asset screen. */
export default function AssetGrid({ columns = 'card', children }: AssetGridProps) {
  const [grid, setGrid] = useState<HTMLDivElement | null>(null);
  useGridFlip(grid);
  const miniColumns = useMiniSidebarColumns(grid, columns);
  const frozen = useSidebarGridFreeze(grid, columns);

  return (
    <div
      ref={setGrid}
      className='relative grid gap-x-5 gap-y-2 overflow-x-clip'
      style={{
        gridTemplateColumns: frozen
          ? `repeat(${frozen.columns}, minmax(0, 1fr))`
          : (miniColumns ?? COLUMNS[columns]),
        width: frozen?.width,
      }}
    >
      {children}
    </div>
  );
}
