import type { ArtworkVectorColorMode } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';
import { applySingleColor } from '@makeit-pod/core/artwork/layers/vector/svgColor';

const MIN_RASTER_DIMENSION = 32;
const MAX_RASTER_DIMENSION = 4096;
const MAX_CACHE_ENTRIES = 60;
const MAX_PIXEL_RATIO = 2;

export interface VectorRasterRequest {
  src: string;
  colorMode: ArtworkVectorColorMode;
  fill?: ArtworkColor;
  pixelWidth: number;
  pixelHeight: number;
}

const rasterCache = new Map<string, HTMLCanvasElement>();
const pendingRasters = new Map<string, Promise<HTMLCanvasElement>>();
const svgTextCache = new Map<string, Promise<string>>();

function bucketDimension(size: number, zoom: number, pixelRatio: number): number {
  const target = Math.max(1, size) * Math.max(zoom, 0.01) * pixelRatio;
  const clamped = Math.max(MIN_RASTER_DIMENSION, target);
  return Math.min(MAX_RASTER_DIMENSION, 2 ** Math.ceil(Math.log2(clamped)));
}

export function resolveVectorRasterSize(
  width: number,
  height: number,
  zoom: number,
): { pixelWidth: number; pixelHeight: number } {
  const devicePixelRatio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  const pixelRatio = Math.min(devicePixelRatio, MAX_PIXEL_RATIO);
  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);
  const longSide = bucketDimension(Math.max(safeWidth, safeHeight), zoom, pixelRatio);
  const shortSide = Math.max(
    1,
    Math.round((longSide * Math.min(safeWidth, safeHeight)) / Math.max(safeWidth, safeHeight)),
  );
  return safeWidth >= safeHeight
    ? { pixelWidth: longSide, pixelHeight: shortSide }
    : { pixelWidth: shortSide, pixelHeight: longSide };
}

function getVectorRasterKey(request: VectorRasterRequest): string {
  const fill = request.colorMode === 'single' ? request.fill : undefined;
  return [
    request.pixelWidth,
    request.pixelHeight,
    request.colorMode,
    fill?.hex ?? '',
    fill?.alpha ?? '',
    request.src,
  ].join('|');
}

/** The SVG markup at `src` (or `src` itself when it already is markup), fetched once. */
export function getSvgText(src: string): Promise<string> {
  if (src.trimStart().startsWith('<')) return Promise.resolve(src);
  const cached = svgTextCache.get(src);
  if (cached) return cached;
  const promise = fetch(src)
    .then((response) => {
      if (!response.ok) throw new Error(`Failed to fetch SVG: ${src}`);
      return response.text();
    })
    .catch((error) => {
      svgTextCache.delete(src);
      throw error;
    });
  svgTextCache.set(src, promise);
  return promise;
}

function prepareSvgMarkup(svgText: string, request: VectorRasterRequest): string {
  const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  const root = doc.documentElement;
  if (root.nodeName !== 'svg' || doc.querySelector('parsererror')) {
    throw new Error('Invalid SVG source');
  }
  const svg = root as unknown as SVGSVGElement;
  if (!svg.hasAttribute('viewBox')) {
    const width = Number.parseFloat(svg.getAttribute('width') ?? '');
    const height = Number.parseFloat(svg.getAttribute('height') ?? '');
    if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    }
  }
  svg.setAttribute('width', String(request.pixelWidth));
  svg.setAttribute('height', String(request.pixelHeight));
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  if (request.colorMode === 'single' && request.fill) {
    applySingleColor(svg, request.fill);
  }
  return new XMLSerializer().serializeToString(svg);
}

function loadSvgImage(markup: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load rasterized SVG'));
    };
    image.src = url;
  });
}

function drawToCanvas(
  image: HTMLImageElement,
  pixelWidth: number,
  pixelHeight: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Failed to acquire 2d context for vector raster');
  context.drawImage(image, 0, 0, pixelWidth, pixelHeight);
  return canvas;
}

function storeRaster(key: string, canvas: HTMLCanvasElement): void {
  if (rasterCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = rasterCache.keys().next().value;
    if (oldest !== undefined) rasterCache.delete(oldest);
  }
  rasterCache.set(key, canvas);
}

export async function isRenderableVectorSource(src: string): Promise<boolean> {
  try {
    const svgText = await getSvgText(src);
    const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
    return doc.documentElement.nodeName === 'svg' && !doc.querySelector('parsererror');
  } catch {
    return false;
  }
}

export function getRasterizedVector(request: VectorRasterRequest): HTMLCanvasElement | undefined {
  const key = getVectorRasterKey(request);
  const cached = rasterCache.get(key);
  if (cached) {
    rasterCache.delete(key);
    rasterCache.set(key, cached);
  }
  return cached;
}

export function rasterizeVector(request: VectorRasterRequest): Promise<HTMLCanvasElement> {
  const key = getVectorRasterKey(request);
  const cached = getRasterizedVector(request);
  if (cached) return Promise.resolve(cached);

  const pending = pendingRasters.get(key);
  if (pending) return pending;

  const promise = getSvgText(request.src)
    .then((svgText) => prepareSvgMarkup(svgText, request))
    .then(loadSvgImage)
    .then((image) => {
      const canvas = drawToCanvas(image, request.pixelWidth, request.pixelHeight);
      storeRaster(key, canvas);
      pendingRasters.delete(key);
      return canvas;
    })
    .catch((error) => {
      pendingRasters.delete(key);
      throw error;
    });
  pendingRasters.set(key, promise);
  return promise;
}
