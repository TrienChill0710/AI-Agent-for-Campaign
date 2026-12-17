import type { ThumbnailValue } from '@/components/library/ChangeThumbnailModal';
import { extensionOfContentType } from '@/utils/uploadValidation.util';

export type ThumbnailDraft = Omit<ThumbnailValue, 'file'>;

export const THUMBNAIL_SIZE = 512;

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not read the picked image'));
    image.src = src;
  });

const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not render the thumbnail'))),
      'image/png',
    );
  });

const canvas2d = () => {
  const canvas = document.createElement('canvas');
  canvas.width = THUMBNAIL_SIZE;
  canvas.height = THUMBNAIL_SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not render the thumbnail');
  return { canvas, context };
};

export const withAlpha = (hex: string, opacity = 100) => {
  const alpha = Math.round((Math.min(100, Math.max(0, opacity)) / 100) * 255);
  return `${hex}${alpha.toString(16).padStart(2, '0')}`;
};

const colorBlob = (value: ThumbnailDraft) => {
  const { canvas, context } = canvas2d();

  if (value.gradient) {
    const gradient = context.createLinearGradient(0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE);
    gradient.addColorStop(0, withAlpha(value.gradient.start.color, value.gradient.start.opacity));
    gradient.addColorStop(1, withAlpha(value.gradient.end.color, value.gradient.end.opacity));
    context.fillStyle = gradient;
  } else {
    context.fillStyle = withAlpha(value.color ?? '#000000', value.colorOpacity);
  }

  context.fillRect(0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE);
  return toBlob(canvas);
};

/** Redraws what the modal previews: the picture covers the square, keeping its ratio, then the
 * viewer's zoom and drag are applied around its centre. */
const croppedBlob = async (value: ThumbnailDraft, previewSize: number) => {
  const image = await loadImage(value.imageUrl as string);
  const { canvas, context } = canvas2d();
  const scale = THUMBNAIL_SIZE / previewSize;

  const fit = Math.max(THUMBNAIL_SIZE / image.width, THUMBNAIL_SIZE / image.height);
  const zoom = fit * value.zoom;
  const width = image.width * zoom;
  const height = image.height * zoom;
  const left = (THUMBNAIL_SIZE - width) / 2 + value.offset.x * scale;
  const top = (THUMBNAIL_SIZE - height) / 2 + value.offset.y * scale;

  context.drawImage(image, left, top, width, height);
  return toBlob(canvas);
};

export const isEdited = (value: ThumbnailDraft) =>
  value.zoom !== 1 || value.offset.x !== 0 || value.offset.y !== 0;

/** Turns what the modal shows into the file the upload endpoint takes. An untouched
 * square raster picture is uploaded as it is, so it keeps its own format. */
export async function thumbnailToFile(
  value: ThumbnailDraft,
  name: string,
  previewSize: number,
  sourceFile?: File,
  /** The picture's own size; a picture that is not square is cropped to what the editor showed. */
  natural?: { width: number; height: number },
): Promise<File> {
  if (value.mode === 'color') {
    return new File([await colorBlob(value)], `${name}.png`, { type: 'image/png' });
  }

  if (!value.imageUrl) throw new Error('Pick a picture first');

  if (!isEdited(value)) {
    let original: File;
    if (sourceFile) {
      original = sourceFile;
    } else {
      const blob = await (await fetch(value.imageUrl)).blob();
      const extension = extensionOfContentType(blob.type) ?? 'png';
      original = new File([blob], `${name}.${extension}`, { type: blob.type || 'image/png' });
    }
    const isSquare = !natural || natural.width === natural.height;
    if (original.type !== 'image/svg+xml' && isSquare) return original;
  }

  return new File([await croppedBlob(value, previewSize)], `${name}.png`, { type: 'image/png' });
}
