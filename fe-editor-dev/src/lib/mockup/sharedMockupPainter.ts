import { createMockupRenderer, type MockupRenderer } from '@makeit-pod/core/painterMockup/index';
import type { Mat3, MockupMesh, MockupSpec } from '@makeit-pod/core/renderSpec/schema/mockup';

/**
 * One renderer for every slot the editor paints, so they share one WebGL2 context (browsers
 * cap live contexts); its result is copied into each caller's 2D canvas. Canvas2D where
 * WebGL2 is missing.
 */
let shared: MockupRenderer | null = null;

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** A slot texture painted into a `target` canvas of `width × height` pixels. */
export interface SlotPaint {
  /** The texture (a canvas with the artwork laid out in the slot box). */
  source: TexImageSource & CanvasImageSource;
  /** The slot box the texture covers (logical units). */
  box: { width: number; height: number };
  /** Box → target pixels: a homography (perspective) or an affine map (warp's frame). */
  transform: Mat3;
  mesh?: MockupMesh;
  target: HTMLCanvasElement;
  width: number;
  height: number;
}

/**
 * Paints one slot with the mockup painter — the same drawing the storefront and the server
 * make — into `target`, cleared and sized `width × height`.
 */
export function paintSlot({ source, box, transform, mesh, target, width, height }: SlotPaint) {
  const spec: MockupSpec = {
    version: 1,
    output: { width, height },
    assets: {},
    nodes: [
      {
        kind: 'slot',
        slotId: 'slot',
        width: box.width,
        height: box.height,
        transform,
        ...(mesh ? { mesh } : {}),
        opacity: 1,
        composite: 'source-over',
      },
    ],
  };
  if (target.width !== width) target.width = width;
  if (target.height !== height) target.height = height;
  // Sized even where there is no 2D context (tests), as the canvas renderers it replaces did.
  const out = target.getContext('2d');
  if (!out) return;
  out.setTransform(1, 0, 0, 1, 0, 0);
  out.clearRect(0, 0, width, height);

  shared ??= createMockupRenderer({ createCanvas });
  const result = shared.render(spec, { assets: () => null, slots: () => source });
  out.drawImage(result.canvas, 0, 0);
}
