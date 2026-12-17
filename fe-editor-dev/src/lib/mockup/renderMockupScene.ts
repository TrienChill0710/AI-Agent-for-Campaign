import { bakeMockup, type MockupBakeResult, type MockupSlot } from '@makeit-pod/core/mockup/bake';
import type { MockupColourVariant, MockupScene } from '@makeit-pod/core/mockup/model/scene';
import { planSlotTexture, type PrintAreaOverride } from '@makeit-pod/core/placement/compose';
import { createMockupRenderer, type MockupRenderer } from '@makeit-pod/core/painterMockup/index';
import type { MockupBackend } from '@makeit-pod/core/painterMockup/types';
import type { MockupAssetKey } from '@makeit-pod/core/renderSpec/schema/mockup';
import { loadImage } from '@/lib/artwork/imageCache';
import { toAlphaMask } from '@/lib/editor/alphaMask';

/** What fills a slot: an image (artwork texture, design image) and its pixel size. */
export interface SlotArtwork {
  image: CanvasImageSource;
  width: number;
  height: number;
}

export interface RenderMockupOptions {
  /** The artwork for each slot, or null to leave it empty. */
  artwork: (slot: MockupSlot) => Promise<SlotArtwork | null> | SlotArtwork | null;
  /** Output pixels per scene pixel. */
  outputScale?: number;
  /** Slot texture pixels per slot pixel; defaults to `outputScale`. */
  textureScale?: number;
  colour?: MockupColourVariant;
  overrides?: Record<string, PrintAreaOverride>;
  /** Paint with the Canvas2D backend even when WebGL2 is there. */
  forceCanvas2d?: boolean;
  /** Copy the result into this 2D canvas instead of a new one (sized here). */
  canvas?: HTMLCanvasElement;
}

export interface RenderedMockup {
  canvas: HTMLCanvasElement;
  backend: MockupBackend;
  /** Why Canvas2D painted, when it did. */
  fallbackReason: string | null;
  baked: MockupBakeResult;
  missingAssets: MockupAssetKey[];
  missingSlots: string[];
  unsupported: string[];
}

function blankCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function canvas2d(width: number, height: number) {
  const canvas = blankCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No 2D context');
  return { canvas, context };
}

/**
 * One renderer per backend for every scene, so one WebGL2 context: a context per render would
 * pile up until the browser drops them. Each result is copied out to the caller's canvas.
 */
const renderers: Partial<Record<MockupBackend, MockupRenderer>> = {};

function rendererFor(backend: MockupBackend): MockupRenderer {
  renderers[backend] ??= createMockupRenderer({ createCanvas: blankCanvas, prefer: backend });
  return renderers[backend];
}

async function loadAssets(
  baked: MockupBakeResult,
): Promise<Map<MockupAssetKey, CanvasImageSource>> {
  const images = new Map<MockupAssetKey, CanvasImageSource>();
  await Promise.all(
    Object.entries(baked.spec.assets).map(async ([key, asset]) => {
      const url = baked.assetSources[key];
      if (!url) return;
      const image = await loadImage(url).catch(() => null);
      if (!image) return;
      // Masks are alpha files once uploaded; until then convert as the editor does.
      images.set(key, asset.role === 'alpha' ? (toAlphaMask(image) ?? image) : image);
    }),
  );
  return images;
}

/** The slot texture: the artwork laid out in the slot box as the editor lays out a design. */
function slotCanvas(
  slot: MockupSlot,
  artwork: SlotArtwork,
  scale: number,
  override?: PrintAreaOverride,
): HTMLCanvasElement {
  const texture = {
    width: Math.max(1, Math.round(slot.width * scale)),
    height: Math.max(1, Math.round(slot.height * scale)),
  };
  const plan = planSlotTexture(slot, artwork, texture, override);
  const { canvas, context } = canvas2d(texture.width, texture.height);
  const { x, y, width, height } = plan.artworkRect;
  context.drawImage(artwork.image, x, y, width, height);
  return canvas;
}

/**
 * A mockup scene baked (`bakeMockup`) and painted by `painterMockup` (WebGL2, or Canvas2D
 * where WebGL2 is missing): the same image the storefront and the server make.
 */
export async function renderMockupScene(
  scene: MockupScene,
  options: RenderMockupOptions,
): Promise<RenderedMockup> {
  const baked = bakeMockup(scene, {}, options.colour);
  const outputScale = options.outputScale ?? 1;
  const textureScale = options.textureScale ?? outputScale;
  const assets = await loadAssets(baked);
  const slots = new Map<string, HTMLCanvasElement>();
  await Promise.all(
    baked.slots.map(async (slot) => {
      const artwork = await options.artwork(slot);
      if (artwork) {
        slots.set(
          slot.slotId,
          slotCanvas(slot, artwork, textureScale, options.overrides?.[slot.slotId]),
        );
      }
    }),
  );

  const renderer = rendererFor(options.forceCanvas2d ? 'canvas2d' : 'webgl2');
  const {
    canvas: painted,
    backend,
    fallbackReason,
    ...report
  } = renderer.render(
    baked.spec,
    {
      assets: (key) => (assets.get(key) as TexImageSource & CanvasImageSource) ?? null,
      slots: (slotId) => slots.get(slotId) ?? null,
    },
    { outputScale },
  );
  // Copied now: a WebGL drawing buffer may be cleared once this task ends.
  const canvas = options.canvas ?? blankCanvas(painted.width, painted.height);
  canvas.width = painted.width;
  canvas.height = painted.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No 2D context');
  context.drawImage(painted, 0, 0);
  return {
    canvas,
    backend,
    fallbackReason,
    baked,
    missingAssets: report.missingAssets,
    missingSlots: report.missingSlots,
    unsupported: report.unsupported,
  };
}
