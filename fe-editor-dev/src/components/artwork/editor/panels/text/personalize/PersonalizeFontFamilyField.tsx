'use client';

import type React from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import FontMultiSelectPicker from '../fonts/FontMultiSelectPicker';
import { getFontFamilyLabel } from '@/constants/artwork.constants';
import { DEFAULT_ARTWORK_TEXT_FONT_FAMILY } from '@makeit-pod/core/artwork/layers/text/defaults';

const MAX_ROWS = 2;
const MAX_MEASURED_CHIPS = 12;
const MAX_OVERFLOW_LABEL = 99;

function FontChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove?: () => void;
}): React.ReactElement {
  return (
    <span className='t12-regular flex h-6 max-w-full items-center gap-0.5 rounded-2xl bg-(--background-neutral-medium) px-2 text-(--content-neutral-strong)'>
      <span className='truncate'>{label}</span>
      {onRemove ? (
        <button
          type='button'
          aria-label={`Remove ${label}`}
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          className='pointer-events-auto flex size-4 shrink-0 cursor-pointer items-center justify-center text-(--content-neutral-medium)'
        >
          <X size={16} />
        </button>
      ) : null}
    </span>
  );
}

function FontChipList({
  families,
  lockedFamily,
  onRemove,
}: {
  families: string[];
  lockedFamily: string;
  onRemove: (family: string) => void;
}): React.ReactElement {
  const containerRef = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(0);
  const [fit, setFit] = useState({ key: '', count: 0 });

  const capped = Math.min(families.length, MAX_MEASURED_CHIPS);
  const measureKey = `${width}::${families.join('|')}`;
  const visibleCount = fit.key === measureKey ? fit.count : capped;
  const overflow = families.length - visibleCount;

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const node = containerRef.current;
    if (!node || visibleCount <= 1) return;
    const rows = new Set(Array.from(node.children, (child) => (child as HTMLElement).offsetTop));
    if (rows.size > MAX_ROWS) setFit({ key: measureKey, count: visibleCount - 1 });
  }, [measureKey, visibleCount]);

  return (
    <span
      ref={containerRef}
      className='pointer-events-none relative flex min-w-0 flex-1 flex-wrap gap-2'
    >
      {families.slice(0, visibleCount).map((family) => (
        <FontChip
          key={family}
          label={getFontFamilyLabel(family)}
          onRemove={family === lockedFamily ? undefined : () => onRemove(family)}
        />
      ))}
      {overflow > 0 ? <FontChip label={`+${Math.min(overflow, MAX_OVERFLOW_LABEL)}`} /> : null}
    </span>
  );
}

export default function PersonalizeFontFamilyField({
  families,
  weight,
  onChange,
}: {
  families: string[] | undefined;
  weight: number;
  onChange: (families: string[] | undefined) => void;
}): React.ReactElement {
  const selected = useMemo(() => {
    const list = families ?? [];
    return list.includes(DEFAULT_ARTWORK_TEXT_FONT_FAMILY)
      ? list
      : [DEFAULT_ARTWORK_TEXT_FONT_FAMILY, ...list];
  }, [families]);

  const lockedValues = useMemo(() => [DEFAULT_ARTWORK_TEXT_FONT_FAMILY], []);

  const handleChange = (next: string[]) => {
    onChange(
      next.includes(DEFAULT_ARTWORK_TEXT_FONT_FAMILY)
        ? next
        : [DEFAULT_ARTWORK_TEXT_FONT_FAMILY, ...next],
    );
  };

  return (
    <FontMultiSelectPicker
      values={selected}
      weight={weight}
      lockedValues={lockedValues}
      onChange={handleChange}
      renderTrigger={({ ref, isOpen, toggle }) => (
        <div
          className={`group relative flex min-h-10 w-full items-start gap-2 rounded-xl p-2 transition-colors ${
            isOpen
              ? 'bg-(--background-neutral-light) ring-1 ring-(--border-primary-light-selected) ring-inset'
              : 'hover:bg-(--background-neutral-light)'
          }`}
        >
          <button
            ref={ref}
            type='button'
            aria-label='Fonts buyers can choose from'
            aria-expanded={isOpen}
            onClick={toggle}
            className='absolute inset-0 cursor-pointer rounded-xl'
          />
          <FontChipList
            families={selected}
            lockedFamily={DEFAULT_ARTWORK_TEXT_FONT_FAMILY}
            onRemove={(family) => handleChange(selected.filter((item) => item !== family))}
          />
          <span
            className={`pointer-events-none relative flex size-6 shrink-0 items-center justify-center text-(--content-neutral-light) transition-opacity ${
              isOpen ? '' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <Plus size={16} />
          </span>
        </div>
      )}
    />
  );
}
