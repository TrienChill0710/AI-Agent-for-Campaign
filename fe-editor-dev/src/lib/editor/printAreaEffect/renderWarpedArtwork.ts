import { renderWarpMeshToCanvas } from '@/lib/editor/warp';
import type { RenderedWarpBitmap } from '@/lib/editor/warp/renderWarpMeshToCanvas';

interface RenderWarpedArtworkArgs {
  sourceCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  pixelRatio: number;
  mesh: Parameters<typeof renderWarpMeshToCanvas>[2];
  sourceMesh: Parameters<typeof renderWarpMeshToCanvas>[1];
  triangles: Parameters<typeof renderWarpMeshToCanvas>[3];
}

export function renderWarpedArtwork({
  sourceCanvas,
  width,
  height,
  pixelRatio,
  mesh,
  sourceMesh,
  triangles,
}: RenderWarpedArtworkArgs): RenderedWarpBitmap {
  return renderWarpMeshToCanvas(
    sourceCanvas,
    sourceMesh,
    mesh,
    triangles,
    width,
    height,
    undefined,
    pixelRatio,
  );
}
