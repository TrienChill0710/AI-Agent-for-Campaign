import { IMAGE_UPLOAD_EXTENSIONS } from '@/lib/artwork/imageUploadValidation';
import { VECTOR_UPLOAD_EXTENSIONS } from '@/lib/artwork/vectorUploadValidation';
import { extensionOf, extensionOfContentType } from '@/utils/uploadValidation.util';

export const UNSUPPORTED_IMPORT_FILE_MESSAGE =
  'Unsupported file. Only PNG, JPG and SVG files are supported.';

export type ImportFileKind = 'image' | 'vector';

export function classifyImportFile(file: File): ImportFileKind | null {
  const extension = extensionOf(file.name) || extensionOfContentType(file.type) || '';
  if (IMAGE_UPLOAD_EXTENSIONS.includes(extension)) return 'image';
  if (VECTOR_UPLOAD_EXTENSIONS.includes(extension)) return 'vector';
  return null;
}
