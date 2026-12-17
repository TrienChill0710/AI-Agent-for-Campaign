import { UPLOAD_KIND_RULES } from '@/constants/upload.constant';
import { withTimeout } from '@/lib/artwork/runtimePlugins/source';
import { uploadFile } from '@/lib/services/upload.service';
import { extensionOfContentType } from '@/utils/uploadValidation.util';

const MAX_THUMBNAIL_BYTES = UPLOAD_KIND_RULES.image.maxSize;

export async function dataUrlToFile(dataUrl: string, baseName: string): Promise<File> {
  const blob = await (await fetch(dataUrl)).blob();
  if (blob.size > MAX_THUMBNAIL_BYTES) {
    throw new Error(`${baseName} is too large (${blob.size} bytes)`);
  }
  const extension = extensionOfContentType(blob.type) ?? 'png';
  return new File([blob], `${baseName}.${extension}`, { type: blob.type });
}

export function withAbortTimeout<T>(
  run: (signal: AbortSignal) => Promise<T>,
  what: string,
  timeoutMs: number,
): Promise<T> {
  const controller = new AbortController();
  return withTimeout(run(controller.signal), what, timeoutMs).catch((error: unknown) => {
    controller.abort();
    throw error;
  });
}

export async function uploadThumbnailDataUrl(
  dataUrl: string,
  baseName: string,
  signal?: AbortSignal,
): Promise<string> {
  const file = await dataUrlToFile(dataUrl, baseName);
  const { key } = await uploadFile('image', file, { variant: 'thumbnail', signal });
  if (!key) throw new Error(`${baseName} upload returned no key`);
  return key;
}
