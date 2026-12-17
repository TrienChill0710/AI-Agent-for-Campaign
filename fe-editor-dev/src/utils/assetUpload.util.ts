import toast from '@/components/system/Toast/Toast';
import type { UploadFile } from '@/components/upload/UploadFileList';
import { removeFileExtension } from '@/utils/fileUpload.util';
import type { UploadKind } from '@/types/upload.types';
import { screenFilesForKind, uploadRejectionMessage } from '@/utils/uploadValidation.util';

/** Spec: at most 200 files per upload (US-13H §4, OQ-VEC-O1). */
export const UPLOAD_BATCH_LIMIT = 200;

export const MB = 1024 * 1024;

export interface AssetUploadPolicy {
  endpoint: string;
  kind: UploadKind;
  types: string[];
  extensions: string[];
  /** The OS picker's filter. */
  accept: string;
  /** Bytes a file of this kind may have; null means no limit. */
  maxSize: (file: File) => number | null;
  invalidMessage: string;
  sizeMessage: (file: File) => string;
  emptyFileMessage: string;
  emptyFolderMessage: string;
  batchLimitMessage: string;
  /** Some files went up and some were dropped; absent, the drop is reported by reason instead. */
  partialMessage?: (uploaded: number, failed: number) => string;
}

export type UploadRejection = 'format' | 'size' | 'empty';

export const hasExtension = (file: File, extensions: string[]) =>
  extensions.some((extension) => file.name.toLowerCase().endsWith(extension));

export const isAcceptedUpload = (
  file: File,
  policy: Pick<AssetUploadPolicy, 'types' | 'extensions'>,
) => policy.types.includes(file.type) || hasExtension(file, policy.extensions);

export function rejectUpload(file: File, policy: AssetUploadPolicy): UploadRejection | null {
  if (!isAcceptedUpload(file, policy)) return 'format';
  if (file.size === 0) return 'empty';
  const limit = policy.maxSize(file);
  if (limit !== null && file.size > limit) return 'size';
  return null;
}

export const rejectionMessage = (file: File, reason: UploadRejection, policy: AssetUploadPolicy) =>
  reason === 'format'
    ? policy.invalidMessage
    : reason === 'empty'
      ? policy.emptyFileMessage
      : policy.sizeMessage(file);

export type UploadFailure = UploadRejection | 'content';

export interface UploadScreening {
  valid: File[];
  failed: File[];
  rejected: Array<{ file: File; reason: UploadFailure }>;
  /** What to tell the user right away, before anything is uploaded. */
  error?: string;
}

/** A folder pick lists the system's own files too (.DS_Store, Thumbs.db); they are not part of the upload. */
const isSystemFile = (file: File) =>
  file.name.startsWith('.') || /^(thumbs\.db|desktop\.ini)$/i.test(file.name);

/**
 * Splits a pick into what goes up and what does not. Invalid files never stop
 * the valid ones (EC-VEC-C1, EC-PAT-04); the batch is refused only when it is
 * over the limit or nothing in it can be uploaded.
 */
export function screenUploadFiles(
  files: File[],
  policy: AssetUploadPolicy,
  { fromFolder = false }: { fromFolder?: boolean } = {},
): UploadScreening {
  const picked = fromFolder ? files.filter((file) => !isSystemFile(file)) : files;
  if (fromFolder && files.length > 0 && picked.length === 0) {
    return { valid: [], failed: [], rejected: [], error: policy.emptyFolderMessage };
  }

  if (picked.length > UPLOAD_BATCH_LIMIT) {
    return { valid: [], failed: picked, rejected: [], error: policy.batchLimitMessage };
  }

  const valid: File[] = [];
  const failed: File[] = [];
  const rejected: UploadScreening['rejected'] = [];
  let firstReason: { file: File; reason: UploadRejection } | undefined;

  for (const file of picked) {
    const reason = rejectUpload(file, policy);
    if (!reason) {
      valid.push(file);
      continue;
    }
    failed.push(file);
    rejected.push({ file, reason });
    firstReason ??= { file, reason };
  }

  if (!firstReason) return { valid, failed, rejected };

  if (valid.length === 0) {
    return {
      valid,
      failed,
      rejected,
      error: fromFolder
        ? policy.emptyFolderMessage
        : rejectionMessage(firstReason.file, firstReason.reason, policy),
    };
  }

  // With a partial-upload copy the drop is reported once the upload lands.
  return policy.partialMessage
    ? { valid, failed, rejected }
    : {
        valid,
        failed,
        rejected,
        error: rejectionMessage(firstReason.file, firstReason.reason, policy),
      };
}

/** A screen for `useUpload`: toasts the rejection and hands back what may go up. */
export async function screenAssetUpload(
  files: File[],
  policy: AssetUploadPolicy,
  options: { fromFolder?: boolean } = {},
): Promise<UploadScreening> {
  const screened = screenUploadFiles(files, policy, options);
  if (!screened.valid.length) return screened;

  const { valid, rejected } = await screenFilesForKind(policy.kind, screened.valid);
  const [firstRejected] = rejected;
  if (!firstRejected) return screened;

  const failed = [...screened.failed, ...rejected.map(({ file }) => file)];
  const allRejected = [...screened.rejected, ...rejected];
  const message = uploadRejectionMessage(policy.kind, firstRejected.reason);
  if (!valid.length) {
    return {
      valid,
      failed,
      rejected: allRejected,
      error: screened.error ?? (options.fromFolder ? policy.emptyFolderMessage : message),
    };
  }
  return {
    valid,
    failed,
    rejected: allRejected,
    error: screened.error ?? (policy.partialMessage ? undefined : message),
  };
}

const failureCopy = (file: File, reason: UploadFailure, policy: AssetUploadPolicy) => {
  if (reason === 'format') return 'Unsupported file format';
  if (reason === 'size') {
    const limit = policy.maxSize(file);
    return limit ? `File size exceeds ${Math.round(limit / MB)} MB` : 'File is too large';
  }
  return 'Unable to read file';
};

export const rejectedUploadRows = (
  rejected: UploadScreening['rejected'],
  policy: AssetUploadPolicy,
): UploadFile[] =>
  rejected.map(({ file, reason }, index) => ({
    id: `rejected-${Date.now()}-${index}-${file.name}`,
    name: removeFileExtension(file.name),
    status: 'error',
    reason: failureCopy(file, reason, policy),
    file,
  }));

export const screenForPolicy =
  (policy: AssetUploadPolicy) => async (files: File[], input: HTMLInputElement) => {
    const { valid, rejected, error } = await screenAssetUpload(files, policy, {
      fromFolder: input.hasAttribute('webkitdirectory'),
    });
    if (error && !rejected.length) toast.danger(error);
    return { valid, rejected: rejectedUploadRows(rejected, policy) };
  };
