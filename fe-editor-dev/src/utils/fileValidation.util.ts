import { ACCEPTED_TYPES, MAX_FILE_SIZE } from '@/constants/format.constant';

export type FileValidator = (file: File) => string | null;

interface FileValidatorConfig {
  acceptedTypes?: string[];
  maxFileSize?: number;
  typeLabel?: string;
}

const formatMegabytes = (bytes: number) => {
  const megabytes = bytes / (1024 * 1024);
  return Number.isInteger(megabytes) ? `${megabytes}MB` : `${megabytes.toFixed(1)}MB`;
};

const defaultTypeLabel = (acceptedTypes: string[]) =>
  acceptedTypes
    .map((type) => type.split('/')[1]?.toUpperCase() ?? type)
    .join(', ')
    .replace(/, ([^,]*)$/, ' or $1');

export function createFileValidator({
  acceptedTypes = ACCEPTED_TYPES,
  maxFileSize = MAX_FILE_SIZE,
  typeLabel,
}: FileValidatorConfig = {}): FileValidator {
  const label = typeLabel ?? defaultTypeLabel(acceptedTypes);

  return (file: File) => {
    if (!acceptedTypes.includes(file.type)) {
      return `Unsupported file type. Use ${label}.`;
    }
    if (file.size > maxFileSize) {
      return `File is too large. Max ${formatMegabytes(maxFileSize)}.`;
    }
    return null;
  };
}
