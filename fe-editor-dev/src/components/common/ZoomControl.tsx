'use client';

import { ChevronDown } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_ZOOM, MIN_ZOOM, ZOOM_LEVELS } from '@/constants/format.constant';

type ZoomControlProps = {
  zoomPercent: number;
  onZoomChange: (level: number) => void;
  onZoomToFit: () => void;
};

export function ZoomControl({ zoomPercent, onZoomChange, onZoomToFit }: ZoomControlProps) {
  const [showZoomMenu, setShowZoomMenu] = useState(false);
  const zoomMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (zoomMenuRef.current && !zoomMenuRef.current.contains(event.target as Node)) {
        setShowZoomMenu(false);
      }
    };

    if (showZoomMenu) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showZoomMenu]);

  const setZoom = useCallback(
    (level: number) => {
      onZoomChange(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, level)));
      setShowZoomMenu(false);
    },
    [onZoomChange],
  );

  const zoomOut = useCallback(() => {
    const currentIndex = ZOOM_LEVELS.findIndex((level) => level >= zoomPercent);
    setZoom(ZOOM_LEVELS[Math.max(0, currentIndex - 1)]);
  }, [setZoom, zoomPercent]);

  const zoomIn = useCallback(() => {
    const currentIndex = ZOOM_LEVELS.findIndex((level) => level >= zoomPercent);
    setZoom(ZOOM_LEVELS[Math.min(ZOOM_LEVELS.length - 1, currentIndex + 1)]);
  }, [setZoom, zoomPercent]);

  const handleZoomToFit = useCallback(() => {
    onZoomToFit();
    setShowZoomMenu(false);
  }, [onZoomToFit]);

  return (
    <div className='relative' ref={zoomMenuRef}>
      <button
        type='button'
        onClick={() => setShowZoomMenu((value) => !value)}
        className='flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1 text-xs font-bold text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-light)'
      >
        <span>{Math.round(zoomPercent)}%</span>
        <ChevronDown size={16} className='text-(--content-neutral-medium)' />
      </button>

      {showZoomMenu && (
        <div className='absolute bottom-full left-1/2 z-70 mb-2 min-w-40 -translate-x-1/2 overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) shadow-lg'>
          <button
            type='button'
            onClick={handleZoomToFit}
            className='w-full px-4 py-2 text-left text-sm text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-light)'
          >
            Zoom to fit
          </button>
          {ZOOM_LEVELS.map((level) => (
            <button
              type='button'
              key={level}
              onClick={() => setZoom(level)}
              className='w-full px-4 py-2 text-left text-sm text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-light)'
            >
              {level}%
            </button>
          ))}
          <div className='h-px bg-(--border-neutral-light)' />
          <button
            type='button'
            onClick={zoomIn}
            className='w-full px-4 py-2 text-left text-sm text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-light)'
          >
            Zoom in
          </button>
          <button
            type='button'
            onClick={zoomOut}
            className='w-full px-4 py-2 text-left text-sm text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-light)'
          >
            Zoom out
          </button>
        </div>
      )}
    </div>
  );
}
