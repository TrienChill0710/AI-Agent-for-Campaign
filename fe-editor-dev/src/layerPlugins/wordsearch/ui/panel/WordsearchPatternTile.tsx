'use client';

import { toSvgPathData } from '@makeit-pod/core/artwork/engines/path/serialize';
import type { RenderNode } from '@makeit-pod/core/artwork/plugin/api';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { buildShapeMask } from '@makeit-pod/core/artwork/layers/wordsearch/engine/shape-mask';
import {
  WsDirection,
  type WsCellStyle,
  type WsHighlight,
  type WsShape,
} from '@makeit-pod/core/artwork/layers/wordsearch/engine/wordsearch.enum';
import { paintCell } from '@makeit-pod/core/artwork/layers/wordsearch/paint/wordsearch-cell-styles';
import { paintHighlight } from '@makeit-pod/core/artwork/layers/wordsearch/paint/wordsearch-highlights';
import {
  isBrushHighlight,
  loadBrush,
} from '@makeit-pod/core/artwork/layers/wordsearch/paint/wordsearch-brush-loader';
import type {
  CellBox,
  WsBrush,
} from '@makeit-pod/core/artwork/layers/wordsearch/paint/wordsearch-paint-types';
import { WordsearchPickerGroup } from './wordsearch-ui.enum';

const VIEW = 100;
const SAMPLE_HIGHLIGHT_COLOR = '#EB2F96';
const LETTER_FILL = '#52525B';

const rgba = (c: { r: number; g: number; b: number; a: number }) =>
  `rgba(${c.r},${c.g},${c.b},${c.a})`;

const box = (
  row: number,
  col: number,
  size: number,
  x0: number,
  y0: number,
  rows = 1,
  cols = 1,
): CellBox => ({
  row,
  col,
  x: x0 + col * size,
  y: y0 + row * size,
  size,
  letter: 'A',
  edges: { top: row === 0, bottom: row === rows - 1, left: col === 0, right: col === cols - 1 },
});

const letterDot = (b: CellBox) => (
  <circle
    key={`l${b.row}-${b.col}`}
    cx={b.x + b.size / 2}
    cy={b.y + b.size / 2}
    r={b.size * 0.14}
    fill={LETTER_FILL}
  />
);

function nodeToSvg(node: RenderNode, key: string): React.ReactElement | null {
  if (node.kind !== 'path') return null;
  const fill = node.fill?.type === 'solid' ? rgba(node.fill.color) : 'none';
  const stroke = node.stroke?.paint.type === 'solid' ? rgba(node.stroke.paint.color) : undefined;
  return (
    <path
      key={key}
      d={toSvgPathData(node.d, 2)}
      fill={fill}
      stroke={stroke}
      strokeWidth={node.stroke?.width}
      strokeLinecap='round'
      transform={`matrix(${node.transform.join(' ')})`}
    />
  );
}

const nodesToSvg = (nodes: RenderNode[], prefix: string) =>
  nodes.map((node, i) => nodeToSvg(node, `${prefix}${i}`));

function ShapeSample({ shape }: { shape: WsShape }): React.ReactElement {
  const n = 12;
  const mask = buildShapeMask(shape, n, n);
  const size = VIEW / n;
  return (
    <>
      {mask.map((on, i) =>
        on ? (
          <rect
            key={i}
            x={(i % n) * size + 0.5}
            y={Math.floor(i / n) * size + 0.5}
            width={size - 1}
            height={size - 1}
            rx={1.5}
            fill='currentColor'
          />
        ) : null,
      )}
    </>
  );
}

function StyleSample({ style }: { style: WsCellStyle }): React.ReactElement {
  const boxes = [0, 1, 2].flatMap((row) => [0, 1, 2].map((col) => box(row, col, 30, 5, 5, 3, 3)));
  return (
    <>
      {boxes.map((b) => (
        <g key={`${b.row}-${b.col}`}>
          {nodesToSvg(paintCell(style, b), 'c')}
          {letterDot(b)}
        </g>
      ))}
    </>
  );
}

function HighlightSample({ style }: { style: WsHighlight }): React.ReactElement {
  // Brush paths are separate chunks: basic outline until the chunk arrives.
  const [brush, setBrush] = useState<WsBrush | null>(null);
  useEffect(() => {
    let live = true;
    setBrush(null);
    if (isBrushHighlight(style)) void loadBrush(style).then((b) => live && setBrush(b));
    return () => {
      live = false;
    };
  }, [style]);
  const boxes = [0, 1, 2, 3].map((col) => box(0, col, 20, 10, 40));
  const placement = { word: 'ABCD', row: 0, col: 0, dir: WsDirection.E };
  const result = paintHighlight(style, placement, boxes, SAMPLE_HIGHLIGHT_COLOR, {
    seed: 1,
    index: 0,
    brush: brush ?? undefined,
  });
  return (
    <>
      {nodesToSvg(result.under, 'u')}
      {boxes.map(letterDot)}
      {nodesToSvg(result.over, 'o')}
    </>
  );
}

/**
 * Picker thumbnail drawn with the layer's own painters (a style or highlight without one
 * yet falls back like the canvas does). Memoised per value; the picker only mounts it
 * while open.
 */
export default function WordsearchPatternTile({
  group,
  value,
}: {
  group: WordsearchPickerGroup;
  value: string;
}): React.ReactElement {
  const content = useMemo(() => {
    if (group === WordsearchPickerGroup.SHAPE) return <ShapeSample shape={value as WsShape} />;
    if (group === WordsearchPickerGroup.STYLE) return <StyleSample style={value as WsCellStyle} />;
    return <HighlightSample style={value as WsHighlight} />;
  }, [group, value]);
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      className='size-full text-(--content-neutral-strong)'
      aria-hidden='true'
    >
      {content}
    </svg>
  );
}
