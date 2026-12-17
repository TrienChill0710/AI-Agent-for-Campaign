'use client';

import dynamic from 'next/dynamic';
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CollectionFileDrop } from '@/hooks/assets/useCollectionFileDrop';

const NO_TARGET = () => null;

/** Loaded on the first drag, so the Lottie player stays out of the screens' own bundle. */
const AssetDropIcon = dynamic(() => import('@/components/assets/AssetDropIcon'), { ssr: false });

/** Auto width cannot animate, so the pill takes its content's measured width and eases between names. */
function DropHint({ name }: { name: string }) {
  const content = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>();

  // biome-ignore lint/correctness/useExhaustiveDependencies: `name` is the re-measure trigger — the content width changes with the rendered name, which the effect reads from the DOM, not from `name`
  useLayoutEffect(() => {
    if (content.current) setWidth(content.current.offsetWidth);
  }, [name]);

  return (
    <div
      role='status'
      style={{
        borderRadius: 20,
        width,
        transition: 'width 360ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className='absolute bottom-4 left-1/2 -translate-x-1/2 overflow-hidden bg-(--background-neutral-strong) text-(--content-on-subtle-action-primary) shadow-(--effect-elevation-bottom-100)'
    >
      <div ref={content} className='flex w-max items-center gap-3 px-5 py-3'>
        <span className='block h-9.5 w-12 shrink-0'>
          <AssetDropIcon />
        </span>
        <span className='t14-medium whitespace-nowrap'>
          Drop file to upload them to <strong className='t14-bold'>{name}</strong>
        </span>
      </div>
    </div>
  );
}

/** Over the grid while files are dragged in: the outline for the grid, and a hint for either target. */
export default function AssetDropOverlay({ drop }: { drop: CollectionFileDrop }) {
  const target = useSyncExternalStore(drop.subscribe, drop.getTarget, NO_TARGET);
  if (!target) return null;

  return (
    <div className='pointer-events-none absolute inset-0 z-10'>
      {target.collectionId === null ? (
        <div className='absolute inset-0 rounded-2xl border-2 border-(--border-primary-default)' />
      ) : null}
      <DropHint name={target.name} />
    </div>
  );
}
