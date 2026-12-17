import type { MediaToolbarPlaceholderConfig } from '@/lib/artwork/assets/testAsset';
import { uploadTestImage } from '@/lib/artwork/assets/uploadTestImage';
import { normaliseImageFile } from '@/lib/artwork/imageSource';
import { validateImageFile } from '@/lib/artwork/imageUploadValidation';

export const IMAGE_TEST_ASSET_CONFIG: MediaToolbarPlaceholderConfig = {
  testedFlag: 'testedWithImage',
  originalSrcKey: 'placeholderSrc',
  clearKeys: ['testedWithImage', 'placeholderSrc'],
  validateFile: validateImageFile,
  uploadKind: 'image',
  prepareFile: async (file) => (await normaliseImageFile(file)).file,
  upload: uploadTestImage,
  uploadFailedMessage: 'Could not upload the image. Please try again.',
};
