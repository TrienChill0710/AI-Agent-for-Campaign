import { describe, expect, it, vi } from 'vitest';
import type { TextGeometry } from '@makeit-pod/core/artwork/engines/text/types';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { renderVectorText } from '@/lib/artwork/textEngine/render/renderVectorText';
import type { PathCommand } from '@makeit-pod/core/artwork/engines/path/types';

function makeCtx() {
  const gradient = { addColorStop: vi.fn() };
  return {
    createLinearGradient: vi.fn(() => gradient),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    fillStyle: '',
  } as unknown as CanvasRenderingContext2D & { createLinearGradient: ReturnType<typeof vi.fn> };
}

function boxPath(x: number, width: number): PathCommand[] {
  return [{ type: 'M', x, y: 0 }, { type: 'L', x: x + width, y: 10 }, { type: 'Z' }];
}

// Glyph ink sits at 60..100 (right-aligned in a 100px box) while `bounds` is the
// pre-align layout box at 0..40, mirroring what layoutTextBox returns.
function makeGeometry(paths: PathCommand[][]): TextGeometry {
  return {
    glyphs: [],
    lineRanges: [],
    paths,
    bounds: { x: 0, y: 0, width: 40, height: 10 },
    metrics: { ascent: 10, descent: 0, lineHeightPx: 10 },
  } as unknown as TextGeometry;
}

function makeLayer(colorMode: 'solid' | 'gradient'): ArtworkTextLayer {
  return {
    fill: {
      colorMode,
      color: '#112233',
      opacity: 100,
      gradient: {
        start: { color: '#ff0000', opacity: 100 },
        end: { color: '#0000ff', opacity: 100 },
      },
    },
  } as unknown as ArtworkTextLayer;
}

describe('renderVectorText', () => {
  it('spans the gradient across the aligned glyph ink, not the pre-align bounds', () => {
    const ctx = makeCtx();

    renderVectorText(ctx, makeGeometry([boxPath(60, 40)]), makeLayer('gradient'));

    expect(ctx.createLinearGradient).toHaveBeenCalledWith(60, 0, 100, 0);
  });

  it('keeps the layout bounds span for left-aligned text', () => {
    const ctx = makeCtx();

    renderVectorText(ctx, makeGeometry([boxPath(0, 40)]), makeLayer('gradient'));

    expect(ctx.createLinearGradient).toHaveBeenCalledWith(0, 0, 40, 0);
  });

  it('falls back to the layout bounds when there are no drawable paths', () => {
    const ctx = makeCtx();

    renderVectorText(ctx, makeGeometry([]), makeLayer('gradient'));

    expect(ctx.createLinearGradient).toHaveBeenCalledWith(0, 0, 40, 0);
  });

  it('does not build a gradient for solid fill', () => {
    const ctx = makeCtx();

    renderVectorText(ctx, makeGeometry([boxPath(60, 40)]), makeLayer('solid'));

    expect(ctx.createLinearGradient).not.toHaveBeenCalled();
    expect(ctx.fill).toHaveBeenCalledWith('nonzero');
  });
});
