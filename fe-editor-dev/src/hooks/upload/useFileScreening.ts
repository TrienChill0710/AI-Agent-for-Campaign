import { useCallback } from 'react';
import toast from '@/components/system/Toast/Toast';
import {
  screenFilesForKind,
  type UploadConstraint,
  uploadRejectionMessage,
} from '@/utils/uploadValidation.util';

export function useFileScreening(extensions: string[], maxFileSize: number) {
  return useCallback(
    async (files: File[]): Promise<File[]> => {
      const constraint: UploadConstraint = { extensions, maxSize: maxFileSize };
      const { valid, rejected } = await screenFilesForKind('image', files, constraint);
      const grouped = new Map<string, string[]>();
      for (const { file, reason } of rejected) {
        const message = uploadRejectionMessage('image', reason, constraint);
        grouped.set(message, [...(grouped.get(message) ?? []), file.name]);
      }
      for (const [message, names] of grouped) toast.danger(message, names.join(', '));
      return valid;
    },
    [extensions, maxFileSize],
  );
}
