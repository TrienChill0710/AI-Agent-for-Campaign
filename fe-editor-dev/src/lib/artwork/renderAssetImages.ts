import { applySingleColor } from '@makeit-pod/core/artwork/layers/vector/svgColor';
import type { RenderAsset } from '@makeit-pod/core/renderSpec/schema/spec';
import { getCachedImage, loadImage } from '@/lib/artwork/imageCache';
import { getSvgText } from '@/lib/artwork/vectorRasterize';
import { normaliseVectorMarkup } from '@/lib/artwork/vectorSource';

/** Drawn SVGs kept (each one a decoded image of its normalised, maybe recoloured, markup). */
const MAX_SVG_IMAGES = 60;

/** Loaded SVG images by `svgKey`; null when the file could not be read or drawn. */
const svgImages = new Map<string, HTMLImageElement | null>();
const pendingSvgImages = new Map<string, Promise<HTMLImageElement | null>>();
/** Raster URLs that failed, so a redraw does not ask again. */
const failedImages = new Set<string>();

const isSvgAsset = (asset: RenderAsset) =>
  asset.mediaType === 'image/svg+xml' || asset.recolor !== undefined;

const svgKey = (url: string, asset: RenderAsset) =>
  asset.recolor ? `${url}#recolor:${asset.recolor.hex}:${asset.recolor.alpha ?? 100}` : url;

function rememberSvg(key: string, image: HTMLImageElement | null) {
  svgImages.delete(key);
  svgImages.set(key, image);
  if (svgImages.size > MAX_SVG_IMAGES) {
    const oldest = svgImages.keys().next().value;
    if (oldest !== undefined) svgImages.delete(oldest);
  }
}

/**
 * The SVG at `url` as the render server draws it: normalised (`normaliseSvg`: explicit
 * viewBox and size, nothing external) and, for a single-colour vector, its fills replaced.
 */
async function svgDataUrl(url: string, recolor: RenderAsset['recolor']): Promise<string> {
  const text = await getSvgText(url);
  const markup = normaliseVectorMarkup(text)?.markup ?? text;
  const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
  if (recolor) applySingleColor(doc.documentElement, recolor);
  const serialised = new XMLSerializer().serializeToString(doc);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialised)}`;
}

function loadSvgImage(url: string, asset: RenderAsset): Promise<HTMLImageElement | null> {
  const key = svgKey(url, asset);
  const pending = pendingSvgImages.get(key);
  if (pending) return pending;
  const promise = svgDataUrl(url, asset.recolor)
    .then(
      (dataUrl) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => resolve(null);
          image.src = dataUrl;
        }),
    )
    .catch(() => null)
    .then((image) => {
      pendingSvgImages.delete(key);
      rememberSvg(key, image);
      return image;
    });
  pendingSvgImages.set(key, promise);
  return promise;
}

/**
 * The loaded image an asset draws from `url`: the image, null when it cannot be loaded,
 * undefined while it has not been loaded yet (`loadRenderAssetImage`).
 */
export function renderAssetImage(
  url: string,
  asset: RenderAsset,
): HTMLImageElement | null | undefined {
  if (isSvgAsset(asset)) return svgImages.get(svgKey(url, asset));
  if (failedImages.has(url)) return null;
  return getCachedImage(url);
}

/** Loads the image an asset draws from `url` (once per URL); null when it cannot be loaded. */
export function loadRenderAssetImage(
  url: string,
  asset: RenderAsset,
): Promise<HTMLImageElement | null> {
  const known = renderAssetImage(url, asset);
  if (known !== undefined) return Promise.resolve(known);
  if (isSvgAsset(asset)) return loadSvgImage(url, asset);
  return loadImage(url).catch(() => {
    failedImages.add(url);
    return null;
  });
}
