import type { PathCommand } from '@makeit-pod/core/artwork/engines/path/types';
import { getTextCaretGeometry } from '@makeit-pod/core/artwork/engines/text/caret';
import { getTextSelectionRects } from '@makeit-pod/core/artwork/engines/text/selection';
import type { TextGeometry } from '@makeit-pod/core/artwork/engines/text/types';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { applyEnvelopeTextWarp } from '@makeit-pod/core/artwork/layers/text/warp/applyWarp';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

type MarkRect = { x: number; top: number; width: number; height: number };

const EDGE_STEP = 4;

function rectPath({ x, top, width, height }: MarkRect): PathCommand[] {
  const steps = Math.max(1, Math.ceil(width / EDGE_STEP));
  const path: PathCommand[] = [{ type: 'M', x, y: top }];
  for (let i = 1; i <= steps; i++) path.push({ type: 'L', x: x + (width * i) / steps, y: top });
  for (let i = steps; i >= 0; i--) {
    path.push({ type: 'L', x: x + (width * i) / steps, y: top + height });
  }
  path.push({ type: 'Z' });
  return path;
}

function warpRects(layer: ArtworkTextLayer, base: TextGeometry, rects: MarkRect[]) {
  if (rects.length === 0 || base.glyphs.length === 0) return [];
  const anchor = base.glyphs[0];
  const baselineY = Math.max(...base.glyphs.map((glyph) => glyph.y));
  const marks = rects.map((rect) => ({
    ...anchor,
    x: rect.x,
    y: baselineY,
    path: rectPath(rect),
  }));
  const probe: TextGeometry = {
    ...base,
    glyphs: [...base.glyphs.map((glyph) => ({ ...glyph, path: [] })), ...marks],
  };
  const { geometry } = applyEnvelopeTextWarp(artworkTextWarps, probe, layer);
  return geometry.glyphs
    .slice(base.glyphs.length)
    .map((glyph) => glyph.path)
    .filter((path) => path.length > 0);
}

export function waveCaretPaths(
  layer: ArtworkTextLayer,
  base: TextGeometry,
  caretIndex: number,
  caretWidth: number,
): PathCommand[][] {
  const caret = getTextCaretGeometry(base, caretIndex);
  if (!caret) return [];
  return warpRects(layer, base, [
    { x: caret.x - caretWidth / 2, top: caret.top, width: caretWidth, height: caret.height },
  ]);
}

export function waveSelectionPaths(
  layer: ArtworkTextLayer,
  base: TextGeometry,
  start: number,
  end: number,
): PathCommand[][] {
  return warpRects(
    layer,
    base,
    getTextSelectionRects(base, start, end).map((rect) => ({
      x: rect.x,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    })),
  );
}
