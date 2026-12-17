import { OutlineNotDetectedError } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/svgPathToKnots';
import {
  type ExtractedOutline,
  outlineFromSvg,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/shapeOutline';

/**
 * Read a `File` as text. Resolves with the UTF-8 string contents.
 */
function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file.'));
    reader.readAsText(file);
  });
}

/**
 * Load a `File` (PNG) into an `HTMLImageElement` for canvas tracing.
 */
function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode PNG image.'));
    };
    img.src = url;
  });
}

/**
 * Trace a PNG file into an SVG path string. Uses potrace-js (lazy-loaded so the
 * ~50KB tracer is only pulled into the bundle when a user actually uploads a
 * PNG). Throws `OutlineNotDetectedError` (EC-19) when tracing yields no path.
 *
 * Extracted as its own export so tests can stub the potrace integration
 * without relying on Vite's package resolver (the `potrace-js` package has a
 * broken `main` field and cannot be resolved in jsdom).
 *
 * Strategy: try the original potrace `traceImage` (luminance-based) first.
 * If the result is just a rectangle (= entire image, meaning luminance
 * couldn't distinguish shape from background), fall back to flood-fill
 * bitmap which uses alpha + color similarity to separate shape from bg.
 */
export async function tracePngToSvgPath(file: File): Promise<string> {
  const mod = await import('potrace-js/src/index.js');
  const img = await loadImageFromFile(file);

  // Read the raw pixels once — the alpha mask below (and the flood-fill
  // fallback) both need them.
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new OutlineNotDetectedError('Canvas 2D context unavailable.');
  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, img.width, img.height);
  const data = imageData.data;

  // potrace-js IGNORES alpha (its Bitmap builder reads alpha but never uses
  // it): transparent pixels have RGB 0,0,0 → luminance 0 → traced as BLACK.
  // For a transparent background the whole image therefore traces as a black
  // rectangle whose holes are the LIGHT areas — keeping only those holes
  // turns the light parts into the "shape" and silently drops the dark mass
  // (e.g. a dark crown with light decorations loses its body and bottom). On
  // images WITH transparency, alpha is the authoritative signal instead: the
  // shape = the opaque pixels, transparency = background.
  let hasTransparency = false;
  for (let i = 3; i < data.length; i += 4) {
    if ((data[i] ?? 0) < 128) {
      hasTransparency = true;
      break;
    }
  }

  let pathList: any[] | null = null;
  let isFullImageRect = false;
  let isSuspiciousRect = false;
  let hasRealPath = false;
  let filteredPathList: any[] = [];

  if (!hasTransparency) {
    // Flatten the image onto a WHITE background so transparency behaves like
    // white (not traced) — only meaningful for the luminance retry below.
    const flatCanvas = document.createElement('canvas');
    flatCanvas.width = img.width;
    flatCanvas.height = img.height;
    const flatCtx = flatCanvas.getContext('2d');
    if (!flatCtx) throw new OutlineNotDetectedError('Canvas 2D context unavailable.');
    flatCtx.fillStyle = '#ffffff';
    flatCtx.fillRect(0, 0, img.width, img.height);
    flatCtx.drawImage(img, 0, 0);

    const opts = {
      turnpolicy: 'right' as const,
      turdsize: 50,
      optcurve: true,
      alphamax: 1,
      opttolerance: 0.2,
    };

    // Step 1: luminance-based trace on the ORIGINAL image. potrace traces DARK
    // pixels and treats transparent pixels (RGB 0,0,0) as black:
    // - a LIGHT shape on a transparent bg appears as HOLES in the black region —
    //   the outer rect is filtered out below, the light shape contours remain;
    // - a DARK shape on a transparent bg fuses with the black region → a single
    //   full-image rect → retried on the white-flattened canvas below so the
    //   dark shape is traced directly (with its internal slits as holes).
    pathList = await mod.traceImage(img, opts);

    if (pathList && pathList.length > 0) {
      const fusedRect =
        isPathListFullImageRect(pathList, img.width, img.height) ||
        (pathList.length === 1 && isPathFullImageRect(pathList[0], img.width, img.height, 0.8));
      if (fusedRect) {
        const flatList = await mod.traceCanvas(flatCanvas, opts);
        if (flatList && flatList.length > 0) {
          pathList = flatList;
        }
      }
    }
    if (!pathList || pathList.length === 0) {
      // Nothing dark at all — fall through to the flood-fill below, which
      // reports EC-19 if it finds nothing either.
      pathList = [];
    }

    // Check if the result is just a rectangle covering the entire image
    // (= luminance couldn't separate shape from background).
    isFullImageRect = isPathListFullImageRect(pathList, img.width, img.height);

    // A single path covering >= 80% of the image is likely a dark BACKGROUND
    // blob (e.g. a screenshot with a dark canvas + light shape), not the real
    // shape. potrace only traces dark pixels, so a light-on-dark shape gets
    // skipped and the dark bg is traced as a near-full rectangle. Treat it as
    // suspicious and try the flood-fill fallback.
    isSuspiciousRect =
      pathList.length === 1 && isPathFullImageRect(pathList[0], img.width, img.height, 0.8);

    // Also detect: luminance traced nothing useful (empty or tiny paths only).
    hasRealPath = pathList.some((p) => (p?.curve?.c?.length ?? 0) >= 4);

    // If luminance produced a full-image rectangle PLUS a smaller real shape
    // (e.g. bright bg traced as rect + dark shape traced correctly), filter
    // out the full-image rect and keep only the real shape path(s).
    filteredPathList = pathList;
    if (!isFullImageRect && hasRealPath && pathList.length > 1) {
      const nonRectPaths = pathList.filter((p) => !isPathFullImageRect(p, img.width, img.height));
      if (nonRectPaths.length > 0 && nonRectPaths.length < pathList.length) {
        filteredPathList = nonRectPaths;
      }
    }

    if (!isFullImageRect && !isSuspiciousRect && hasRealPath) {
      // Luminance worked — use this result (filtered if needed).
      const svg = mod.getSVG(filteredPathList, 1, 'curve');
      if (!svg?.includes('<path')) {
        throw new OutlineNotDetectedError('Traced PNG produced no usable outline.');
      }
      return svg;
    }
  }

  // Keep the luminance SVG as a last-resort fallback (used when the flood-fill
  // below finds no real shape — e.g. the image genuinely IS a dark rectangle).
  const luminanceSvg = mod.getSVG(filteredPathList, 1, 'curve');

  // Step 2: luminance failed or produced a (near-)full-image rectangle — or
  // the image has transparency, in which case the luminance trace was skipped
  // entirely (alpha is authoritative there). Build the shape mask:
  // - transparent image → the opaque pixels ARE the shape (transparency is
  //   background by definition; transparent holes inside the shape stay
  //   punched out).
  // - otherwise → flood fill from the border pixels: mark all
  //   background-connected pixels as visited. Unvisited = shape.
  const Bitmap = (mod.Bitmap ?? (await import('potrace-js/src/Bitmap.js')).default) as {
    new (width: number, height: number): { data: number[] };
  };
  const w = img.width;
  const h = img.height;
  const pixelCount = w * h;
  const bitmap = new Bitmap(w, h);
  const visited = new Uint8Array(pixelCount);

  if (hasTransparency) {
    for (let i = 0; i < pixelCount; i++) {
      visited[i] = (data[i * 4 + 3] ?? 0) < 128 ? 1 : 0;
    }
  } else {
    // Flood fill from border pixels: mark all background-connected pixels as
    // visited. Unvisited = shape.
    // Tolerance is PER CHANNEL (not summed) to be stricter — a yellow shape
    // (255,255,0) on white (255,255,255) differs by 255 in blue alone, which
    // exceeds the per-channel threshold so flood fill stops at the shape edge.
    const TOLERANCE = 30;
    const stack: number[] = [];

    for (let x = 0; x < w; x++) {
      stack.push(x);
      stack.push((h - 1) * w + x);
    }
    for (let y = 1; y < h - 1; y++) {
      stack.push(y * w);
      stack.push(y * w + w - 1);
    }

    while (stack.length > 0) {
      const idx = stack.pop() ?? 0;
      if (idx < 0 || idx >= pixelCount || visited[idx]) continue;
      visited[idx] = 1;

      const pi = idx * 4;
      const pa = data[pi + 3] ?? 0;
      const pr = data[pi] ?? 0;
      const pg = data[pi + 1] ?? 0;
      const pb = data[pi + 2] ?? 0;
      const x = idx % w;
      const y = Math.floor(idx / w);

      const tryNeighbor = (nx: number, ny: number): void => {
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
        const nidx = ny * w + nx;
        if (nidx < 0 || nidx >= pixelCount || visited[nidx]) return;
        const ni = nidx * 4;
        const na = data[ni + 3] ?? 0;

        // Transparent neighbor → always spread.
        if (na < 128) {
          stack.push(nidx);
          return;
        }
        // Opaque neighbor:
        // - From transparent pixel: accept as bg seed (boundary crossing).
        // - From opaque pixel: only if color is similar.
        if (pa < 128) {
          stack.push(nidx);
        } else {
          const nr = data[ni] ?? 0;
          const ng = data[ni + 1] ?? 0;
          const nb = data[ni + 2] ?? 0;
          // Per-channel comparison: ALL channels must be within tolerance.
          // This is stricter than sum-of-diffs and correctly stops at a
          // bright shape on a white background (e.g. yellow (255,255,0) vs
          // white (255,255,255): blue diff = 255 > 30 → stop).
          if (
            Math.abs(nr - pr) <= TOLERANCE &&
            Math.abs(ng - pg) <= TOLERANCE &&
            Math.abs(nb - pb) <= TOLERANCE
          ) {
            stack.push(nidx);
          }
        }
      };

      tryNeighbor(x - 1, y);
      tryNeighbor(x + 1, y);
      tryNeighbor(x, y - 1);
      tryNeighbor(x, y + 1);
    }
  }

  for (let i = 0; i < pixelCount; i++) {
    bitmap.data[i] = visited[i] ? 0 : 1;
  }
  let visitedCount = 0;
  for (let i = 0; i < pixelCount; i++) if (visited[i]) visitedCount++;
  const shapeRatio = 1 - visitedCount / pixelCount;

  // Flood-fill found no real shape (everything connected to the border is
  // "background"). The image is genuinely a solid dark rectangle — keep the
  // luminance result instead of tracing leftover noise.
  if (shapeRatio < 0.005) {
    if (filteredPathList.length > 0 && luminanceSvg?.includes('<path')) return luminanceSvg;
    throw new OutlineNotDetectedError('No outline could be traced from the PNG image.');
  }

  pathList = mod.traceBitmap(bitmap, {
    turnpolicy: 'right',
    turdsize: 2,
    optcurve: true,
    alphamax: 1,
    opttolerance: 0.2,
  });
  if (!pathList || pathList.length === 0) {
    throw new OutlineNotDetectedError('No outline could be traced from the PNG image.');
  }

  // Keep ALL valid contours (compound shape support — e.g. a rectangle with
  // diagonal cuts tracing into 3 separate shapes). Filter out only tiny specks
  // (< 4 curve points); every real shape contour is retained.
  const validPaths = pathList.filter((p) => {
    const c = p?.curve?.c;
    return c && c.length >= 4;
  });
  const outerPathList = validPaths.length > 0 ? validPaths : pathList;

  const svg = mod.getSVG(outerPathList, 1, 'curve');
  if (!svg?.includes('<path')) {
    throw new OutlineNotDetectedError('Traced PNG produced no usable outline.');
  }
  return svg;
}

/**
 * Check if a single traced path covers a large share of the image (a
 * background rect). `ratio` = required width & height coverage (default 0.95).
 */
function isPathFullImageRect(
  path: { curve: { c: Array<{ x: number; y: number }> } } | undefined,
  imgW: number,
  imgH: number,
  ratio = 0.95,
): boolean {
  const c = path?.curve?.c;
  if (!c || c.length < 4) return false;
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const pt of c) {
    // potrace leaves the first control-point slot of CORNER segments unset
    // (`new Array(n*3)` sparse array; only slots 1 and 2 are filled) → the
    // hole is `undefined`, not a coordinate. Skip it instead of bailing.
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }
  if (minX === Infinity || maxX <= minX || maxY <= minY) return false;
  const w = maxX - minX;
  const h = maxY - minY;
  return w >= imgW * ratio && h >= imgH * ratio;
}

/**
 * Check if a traced path list is just a rectangle covering the entire image.
 * This happens when potrace's luminance threshold can't distinguish the shape
 * from the background (e.g. colored shape on colored bg).
 */
function isPathListFullImageRect(
  pathList: { curve: { c: Array<{ x: number; y: number }> } }[],
  imgW: number,
  imgH: number,
): boolean {
  if (pathList.length !== 1) return false;
  return isPathFullImageRect(pathList[0], imgW, imgH);
}

/**
 * Extract the wrap outline from an uploaded shape file.
 *
 * Dispatches by MIME type:
 * - `image/svg+xml`: parse the SVG text directly.
 * - `image/png`: trace with potrace-js (dynamic import) → SVG path.
 * - anything else: rejected upstream by the modal validation (EC-17).
 *
 * Returns BOTH the dense `outline` (source of truth for Area-Text layout, the
 * true silhouette — US-07D v1.4) and the legacy 6-knot `knots` (fallback /
 * backward-compat). Throws `OutlineNotDetectedError` (EC-19) when the outline
 * cannot be extracted (empty SVG, no `<path>`, blank/low-contrast PNG).
 *
 * @param file uploaded shape file (already validated for type/size)
 * @param width wrap reference width (layer width)
 * @param fontSize wrap reference font size
 */
export async function extractOutlineFromFile(
  file: File,
  width: number,
  fontSize: number,
): Promise<ExtractedOutline> {
  if (file.type === 'image/svg+xml') {
    return outlineFromSvg(await readFileAsText(file), width, fontSize);
  }
  if (file.type === 'image/png') {
    return outlineFromSvg(await tracePngToSvgPath(file), width, fontSize);
  }
  throw new OutlineNotDetectedError('Unsupported file type for outline extraction.');
}
