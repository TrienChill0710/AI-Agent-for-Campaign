import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import { sessionSourceUrl } from '@/lib/artwork/bakedLayerSpec';
import { getCachedImage, imageSizeOf } from '@/lib/artwork/imageCache';
import { fontEngine } from '@/lib/artwork/textEngine/fonts/fontEngine';

export const editorMediaServices: BakeServices = {
  fontEngine,
  imageSize: (src) => imageSizeOf(getCachedImage(sessionSourceUrl(src))),
};
