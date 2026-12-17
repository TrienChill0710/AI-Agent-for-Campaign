import {
  type ThumbnailCrop,
  type ThumbnailValue,
  thumbnailCrop,
} from '@/components/library/ChangeThumbnailModal';
import type { ThumbnailSaveFields, ThumbnailSourceFields } from '@/types/library.types';

export type UploadThumbnailImage = (
  file: File,
  variant: 'thumbnail' | 'original',
) => Promise<number>;

const urlToFile = async (url: string) => {
  const blob = await (await fetch(url)).blob();
  const extension =
    blob.type === 'image/svg+xml' ? 'svg' : blob.type === 'image/jpeg' ? 'jpg' : 'png';
  return new File([blob], `thumbnail-source.${extension}`, { type: blob.type || 'image/png' });
};

const sourceMediaId = async (value: ThumbnailValue, upload: UploadThumbnailImage) => {
  if (value.sourceMediaId) return value.sourceMediaId;
  try {
    const file = value.sourceFile ?? (value.imageUrl ? await urlToFile(value.imageUrl) : undefined);
    return file ? await upload(file, 'original') : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Uploads the cut and, for a picture, its uncropped source, so the editor can reopen
 * at the same zoom. Without a source the old crop is cleared rather than left to
 * describe a different picture.
 */
export async function thumbnailFields(
  value: ThumbnailValue,
  upload: UploadThumbnailImage,
): Promise<ThumbnailSaveFields> {
  const [thumbnailMediaId, source] = await Promise.all([
    upload(value.file, 'thumbnail'),
    value.mode === 'image' ? sourceMediaId(value, upload) : undefined,
  ]);
  if (!source) return { thumbnailMediaId, thumbnailSourceMediaId: null, thumbnailCrop: null };

  const { zoom, x, y } = thumbnailCrop(value, '');
  return { thumbnailMediaId, thumbnailSourceMediaId: source, thumbnailCrop: { zoom, x, y } };
}

/** The crop the editor reopens on, when the record kept one. */
export function cropFromRecord(record?: ThumbnailSourceFields | null): ThumbnailCrop | undefined {
  const source = record?.thumbnailSourceMedia;
  const crop = record?.thumbnailCrop;
  if (!source?.fileUrl || !crop) return undefined;
  return { sourceUrl: source.fileUrl, sourceMediaId: source.id, ...crop };
}
