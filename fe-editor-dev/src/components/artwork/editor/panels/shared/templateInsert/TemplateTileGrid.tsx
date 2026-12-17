'use client';

import type React from 'react';

export interface TemplateTile {
  id: string;
  name: string;
  /** Image URL (static file or data URL); `undefined` while being made, `null` when it failed. */
  thumb?: string | null;
}

interface TemplateTileGridProps {
  templates: readonly TemplateTile[];
  onSelect: (templateId: string) => void;
  /** Hover / focus / press: lets the kind bake the template before the click inserts it. */
  onPrebake?: (templateId: string) => void;
}

/**
 * 2-column grid of square template tiles; a click inserts a new layer from that template
 * (`onSelect(id)`, never the event). A tile without its thumbnail shows a placeholder (pulsing while it is being made).
 */
export default function TemplateTileGrid({
  templates,
  onSelect,
  onPrebake,
}: TemplateTileGridProps): React.ReactElement {
  return (
    <div className='grid grid-cols-2 gap-3'>
      {templates.map((template) => (
        <button
          key={template.id}
          type='button'
          aria-label={template.name}
          aria-busy={template.thumb === undefined || undefined}
          onPointerEnter={() => onPrebake?.(template.id)}
          onPointerDown={() => onPrebake?.(template.id)}
          onFocus={() => onPrebake?.(template.id)}
          onClick={() => onSelect(template.id)}
          className='flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-(--background-neutral-light) transition-colors hover:bg-(--background-neutral-medium) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border-brand-default)'
        >
          {template.thumb ? (
            // biome-ignore lint/performance/noImgElement: static internal or baked data-URL thumbnail
            <img
              src={template.thumb}
              alt=''
              draggable={false}
              className='h-22.5 max-w-full rounded-lg object-cover'
            />
          ) : (
            <span
              className={`size-22.5 rounded-lg bg-(--background-neutral-medium) ${template.thumb === undefined ? 'motion-safe:animate-pulse' : ''}`}
              aria-hidden='true'
            />
          )}
        </button>
      ))}
    </div>
  );
}
