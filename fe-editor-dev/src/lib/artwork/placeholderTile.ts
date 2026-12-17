export type VectorPlaceholderTileKind = 'add-vector' | 'link-library';
export type ImagePlaceholderTileKind = 'add-image' | 'link-image-library';
export type PlaceholderTileKind = VectorPlaceholderTileKind | ImagePlaceholderTileKind;

const TILE_SIZE = 200;
const SCALE = 2;
const TEXT_COLOR = '#a1a1aa';
const LINE_HEIGHT = 17.5;
const ICON_SIZE = 40;
const ICON_TEXT_GAP = 12;

type IconPiece = { src: string; x: number; y: number; width: number; height: number };

const UPLOAD_ICON: IconPiece = {
  src: '/images/image-layer/placeholder-image-icon.svg',
  x: 0,
  y: 5,
  width: 40,
  height: 30,
};

const LIBRARY_ICON: IconPiece = {
  src: '/images/image-layer/placeholder-library-icon.svg',
  x: 0,
  y: 0.076,
  width: 40,
  height: 36.668,
};

const TILE_SPECS: Record<PlaceholderTileKind, { lines: string[]; icon: IconPiece }> = {
  'add-vector': { lines: ['SHOPPER’S', 'VECTOR HERE'], icon: UPLOAD_ICON },
  'link-library': { lines: ['LINK YOUR', 'VECTOR LIBRARY'], icon: LIBRARY_ICON },
  'add-image': { lines: ['SHOPPER’S', 'IMAGE HERE'], icon: UPLOAD_ICON },
  'link-image-library': { lines: ['LINK YOUR', 'CLIPART LIBRARY'], icon: LIBRARY_ICON },
};

const tileCache = new Map<PlaceholderTileKind, HTMLCanvasElement>();
const pendingTiles = new Map<PlaceholderTileKind, Promise<HTMLCanvasElement>>();

function loadIconImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load ${src}`));
    image.src = src;
  });
}

async function renderTile(kind: PlaceholderTileKind): Promise<HTMLCanvasElement> {
  const { lines, icon } = TILE_SPECS[kind];
  const iconImage = await loadIconImage(icon.src);
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = TILE_SIZE * SCALE;
  canvas.height = TILE_SIZE * SCALE;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  context.scale(SCALE, SCALE);

  const textHeight = lines.length * LINE_HEIGHT;
  const contentHeight = ICON_SIZE + ICON_TEXT_GAP + textHeight;
  const contentTop = (TILE_SIZE - contentHeight) / 2;
  const iconLeft = (TILE_SIZE - ICON_SIZE) / 2;

  context.drawImage(iconImage, iconLeft + icon.x, contentTop + icon.y, icon.width, icon.height);

  context.fillStyle = TEXT_COLOR;
  context.font = `700 17.5px Inter, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const textTop = contentTop + ICON_SIZE + ICON_TEXT_GAP;
  lines.forEach((line, index) => {
    context.fillText(line, TILE_SIZE / 2, textTop + LINE_HEIGHT * (index + 0.5));
  });

  return canvas;
}

export function getPlaceholderTile(kind: PlaceholderTileKind): HTMLCanvasElement | undefined {
  return tileCache.get(kind);
}

export function loadPlaceholderTile(kind: PlaceholderTileKind): Promise<HTMLCanvasElement> {
  const cached = tileCache.get(kind);
  if (cached) return Promise.resolve(cached);
  const pending = pendingTiles.get(kind);
  if (pending) return pending;

  const promise = renderTile(kind)
    .then((canvas) => {
      tileCache.set(kind, canvas);
      return canvas;
    })
    .finally(() => {
      pendingTiles.delete(kind);
    });
  pendingTiles.set(kind, promise);
  return promise;
}
