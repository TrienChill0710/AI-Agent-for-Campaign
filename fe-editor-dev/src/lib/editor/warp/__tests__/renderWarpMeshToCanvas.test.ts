import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWarpMeshToCanvas } from '@/lib/editor/warp/renderWarpMeshToCanvas';
import type { WarpPoint, WarpTriangle } from '@makeit-pod/core/mockup/model/mockup';

// T6: the warp output canvas backing store must be sized at pixelRatio so
// mask fidelity matches the non-warp MaskedArtworkImage path on Retina.
// Returned RenderedWarpBitmap.width/height/x/y stay logical for the
// Konva <KonvaImage width/height> consumer.

const W = 100;
const H = 100;

function sourceCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx?.fillRect(0, 0, w, h);
  return c;
}

function mesh(): { sourceMesh: WarpPoint[]; mesh: WarpPoint[]; triangles: WarpTriangle[] } {
  const sourceMesh: WarpPoint[] = [
    { x: 0, y: 0 },
    { x: W, y: 0 },
    { x: W, y: H },
    { x: 0, y: H },
  ];
  const mesh: WarpPoint[] = [...sourceMesh];
  const triangles: WarpTriangle[] = [
    [0, 1, 2],
    [0, 2, 3],
  ];
  return { sourceMesh, mesh, triangles };
}

describe('renderWarpMeshToCanvas DPR (T6)', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { ...window, devicePixelRatio: 2 });
  });

  it('sizes the backing store at pixelRatio', () => {
    const { sourceMesh, mesh: m, triangles } = mesh();
    const out = renderWarpMeshToCanvas(
      sourceCanvas(W, H),
      sourceMesh,
      m,
      triangles,
      W,
      H,
      undefined,
      2,
    );
    // Backing store at dpr=2 → 2x logical dims.
    expect(out.canvas.width).toBe(W * 2);
    expect(out.canvas.height).toBe(H * 2);
  });

  it('returns logical width/height/x/y regardless of pixelRatio', () => {
    const { sourceMesh, mesh: m, triangles } = mesh();
    const out = renderWarpMeshToCanvas(
      sourceCanvas(W, H),
      sourceMesh,
      m,
      triangles,
      W,
      H,
      undefined,
      2,
    );
    expect(out.width).toBe(W);
    expect(out.height).toBe(H);
    expect(out.x).toBe(0);
    expect(out.y).toBe(0);
  });

  it('defaults pixelRatio to 1 (backing store equals logical)', () => {
    const { sourceMesh, mesh: m, triangles } = mesh();
    const out = renderWarpMeshToCanvas(sourceCanvas(W, H), sourceMesh, m, triangles, W, H);
    expect(out.canvas.width).toBe(W);
    expect(out.canvas.height).toBe(H);
  });
});
