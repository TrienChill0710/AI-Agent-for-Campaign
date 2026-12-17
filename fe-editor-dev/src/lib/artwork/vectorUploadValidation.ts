import { acceptFor, rejectUploadFile, type UploadConstraint } from '@/utils/uploadValidation.util';

export const MAX_VECTOR_FILE_SIZE_MB = 10;
export const VECTOR_UPLOAD_EXTENSIONS: readonly string[] = ['svg'];
const VECTOR_UPLOAD: UploadConstraint = {
  extensions: VECTOR_UPLOAD_EXTENSIONS,
  maxSize: MAX_VECTOR_FILE_SIZE_MB * 1024 * 1024,
};
export const ACCEPTED_VECTOR_STRING = acceptFor('vector', VECTOR_UPLOAD);

export function validateVectorFile(file: File): { ok: true } | { ok: false; message: string } {
  const reason = rejectUploadFile('vector', file, VECTOR_UPLOAD);
  if (reason === 'format') {
    return { ok: false, message: 'Only SVG files are supported.' };
  }

  if (reason === 'size') {
    return {
      ok: false,
      message: `File exceeds ${MAX_VECTOR_FILE_SIZE_MB}MB. Please upload a smaller file.`,
    };
  }

  if (reason === 'empty') {
    return {
      ok: false,
      message: 'The file appears to be corrupted or empty. Please upload a valid file.',
    };
  }

  return { ok: true };
}
