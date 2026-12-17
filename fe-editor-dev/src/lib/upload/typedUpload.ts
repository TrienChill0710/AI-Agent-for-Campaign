import type { UseMutationOptions } from '@tanstack/react-query';
import { uploadFiles } from '@/lib/services/upload.service';
import type { UploadKind, UploadOptions, UploadedMedia } from '@/types/upload.types';

export type UploadVariables = UploadOptions & { files: File[] };

export const uploadMutation = <K extends UploadKind>(
  kind: K,
): UseMutationOptions<UploadedMedia<K>[], Error, UploadVariables> => ({
  mutationFn: ({ files, ...options }) => uploadFiles(kind, files, options),
});
