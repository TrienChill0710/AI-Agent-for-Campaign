import { readJpegOrientation } from '@makeit-pod/core/shared/exifOrientation';
import { loadImageSize } from '@/lib/artwork/imageCache';

type ImageSize = { width: number; height: number };

/** Quality a turned JPEG is encoded again at. */
const UPRIGHT_JPEG_QUALITY = 0.92;

const isJpeg = (file: File) => file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);

function encodeUpright(bitmap: ImageBitmap, file: File): Promise<File | null> {
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  ctx.drawImage(bitmap, 0, 0);
  return new Promise((resolve) =>
    canvas.toBlob(
      (blob) => resolve(blob ? new File([blob], file.name, { type: 'image/jpeg' }) : null),
      'image/jpeg',
      UPRIGHT_JPEG_QUALITY,
    ),
  );
}

/**
 * The image file to store in place of `file`, and its pixel size. A JPEG with an EXIF
 * orientation is turned upright once here, so the browser, the baker and the render server
 * all read the same pixels at the same size; any other file is stored as picked. The size
 * is null when the file cannot be decoded.
 */
export async function normaliseImageFile(
  file: File,
): Promise<{ file: File; size: ImageSize | null }> {
  try {
    const orientation = isJpeg(file)
      ? readJpegOrientation(new Uint8Array(await file.arrayBuffer()))
      : 1;
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const size = { width: bitmap.width, height: bitmap.height };
    const upright = orientation === 1 ? file : await encodeUpright(bitmap, file);
    bitmap.close();
    return { file: upright ?? file, size };
  } catch {
    return { file, size: null };
  }
}

/** The pixel size of a stored image source (library item, uploaded file), or null. */
export function inspectImageSource(src: string): Promise<ImageSize | null> {
  return loadImageSize(src);
}
