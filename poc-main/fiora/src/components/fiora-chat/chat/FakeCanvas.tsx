'use client';

import type { MouseEvent } from 'react';
import type { CanvasLayer } from '../engine/attachments';
import styles from './FakeCanvas.module.css';

export interface FakeLayer extends CanvasLayer {
  /** Position on the artboard, in % */
  box: { x: number; y: number; w: number; h: number };
  tone: 'frame' | 'text' | 'image' | 'shape';
}

export const FAKE_LAYERS: FakeLayer[] = [
  { id: 'hero', name: 'Hero frame', tone: 'frame', box: { x: 8, y: 8, w: 84, h: 52 } },
  { id: 'illustration', name: 'Illustration', tone: 'image', box: { x: 46, y: 14, w: 40, h: 40 } },
  { id: 'headline', name: 'Headline', tone: 'text', box: { x: 12, y: 18, w: 30, h: 16 } },
  { id: 'logo', name: 'Logo', tone: 'shape', box: { x: 12, y: 66, w: 14, h: 10 } },
  { id: 'date', name: 'Date & venue', tone: 'text', box: { x: 12, y: 80, w: 40, h: 8 } },
  { id: 'cta', name: 'Ticket button', tone: 'shape', box: { x: 62, y: 78, w: 26, h: 10 } },
];

export interface FakeCanvasProps {
  selectedIds: string[];
  onSelect: (ids: string[]) => void;
  /** "Select from canvas" was picked: draw attention to the canvas. */
  picking: boolean;
}

/**
 * Stand-in canvas for the test page. Click a layer to select it, Shift-click
 * to add or remove, click the background to clear. Feeds the composer chip.
 */
export function FakeCanvas({ selectedIds, onSelect, picking }: FakeCanvasProps) {
  const toggle = (event: MouseEvent, id: string) => {
    event.stopPropagation();
    if (event.shiftKey || event.metaKey) {
      onSelect(
        selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id],
      );
    } else {
      onSelect([id]);
    }
  };

  return (
    <div className={styles.root} data-picking={picking || undefined}>
      <p className={styles.hint}>
        {picking
          ? 'Click a layer to add it · Shift-click to add more'
          : 'Canvas (mock) · click a layer to select, Shift-click for several'}
      </p>
      <div className={styles.artboard} onClick={() => onSelect([])}>
        {FAKE_LAYERS.map((layer) => (
          <button
            key={layer.id}
            type='button'
            className={`${styles.layer} ${styles[layer.tone]}`}
            data-selected={selectedIds.includes(layer.id) || undefined}
            style={{
              left: `${layer.box.x}%`,
              top: `${layer.box.y}%`,
              width: `${layer.box.w}%`,
              height: `${layer.box.h}%`,
            }}
            aria-pressed={selectedIds.includes(layer.id)}
            onClick={(event) => toggle(event, layer.id)}
          >
            <span className={styles.layerName}>{layer.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
