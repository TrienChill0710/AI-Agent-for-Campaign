import { uploadFile } from '@/lib/services/upload.service';
import { imageSizeOf, loadImage } from '@/lib/artwork/imageCache';
import type { MediaLayerUploadResult } from '@/lib/artwork/assets/types';

export async function uploadTestImage(file: File): Promise<MediaLayerUploadResult> {
  const uploaded = await uploadFile('image', file, { variant: 'original' });
  if (!uploaded?.fileUrl) throw new Error('Upload returned no file url');
  // Warms the cache for the canvas item, and measures the stored (upright) file.
  const size = imageSizeOf(await loadImage(uploaded.fileUrl).catch(() => undefined));
  return {
    src: uploaded.fileUrl,
    ...(size ? { naturalWidth: size.width, naturalHeight: size.height } : {}),
  };
}
