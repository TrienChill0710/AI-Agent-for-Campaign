import { acceptFor, rejectUploadFile, type UploadConstraint } from '@/utils/uploadValidation.util';

export const MAX_FILE_SIZE_MB = 5;
export const IMAGE_UPLOAD_EXTENSIONS: readonly string[] = ['png', 'jpg', 'jpeg'];
const IMAGE_UPLOAD: UploadConstraint = {
  extensions: IMAGE_UPLOAD_EXTENSIONS,
  maxSize: MAX_FILE_SIZE_MB * 1024 * 1024,
};
export const ACCEPTED_IMAGE_STRING = acceptFor('image', IMAGE_UPLOAD);

export const CORRUPT_IMAGE_MESSAGE =
  'The file appears to be corrupted or empty. Please upload a valid image.';

export function validateImageFile(file: File): { ok: true } | { ok: false; message: string } {
  const reason = rejectUploadFile('image', file, IMAGE_UPLOAD);
  if (reason === 'format') {
    return { ok: false, message: 'Only PNG and JPG files are supported.' };
  }

  if (reason === 'size') {
    return {
      ok: false,
      message: `File exceeds ${MAX_FILE_SIZE_MB}MB. Please upload a smaller image.`,
    };
  }

  if (reason === 'empty') {
    return { ok: false, message: CORRUPT_IMAGE_MESSAGE };
  }

  return { ok: true };
}
