import {
  CONTENT_TYPE_BY_EXTENSION,
  FALLBACK_CONTENT_TYPE,
  PUT_CONCURRENCY,
  UPLOAD_KIND_RULES,
} from '@/constants/upload.constant';
import { Upload } from '@/lib/api/sdk.gen';
import type { StagedFileRefDto } from '@/lib/api/types.gen';
import type {
  PresignedUpload,
  UploadKind,
  UploadOptions,
  UploadedMedia,
} from '@/types/upload.types';
import { toUploadBatches } from '@/utils/fileUpload.util';
import { assertUploadable, extensionOf } from '@/utils/uploadValidation.util';

export const contentTypeOf = (file: File) =>
  CONTENT_TYPE_BY_EXTENSION[extensionOf(file.name)] ?? (file.type || FALLBACK_CONTENT_TYPE);

export class StorageUploadError extends Error {
  constructor(
    public readonly fileName: string,
    public readonly status: number,
  ) {
    super(`Upload of ${fileName} was refused by storage (${status})`);
    this.name = 'StorageUploadError';
  }
}

export async function presignUploads(
  kind: UploadKind,
  files: File[],
  { variant, signal }: UploadOptions = {},
): Promise<PresignedUpload[]> {
  const { data } = await Upload.presignUpload({
    body: {
      kind,
      ...(variant ? { variant } : {}),
      files: files.map((file) => ({
        fileName: file.name,
        contentType: contentTypeOf(file),
        fileSize: file.size,
      })),
    },
    signal,
    throwOnError: true,
  });
  return data.data;
}

export async function putToStorage(
  item: PresignedUpload,
  file: File,
  { signal }: Pick<UploadOptions, 'signal'> = {},
): Promise<void> {
  const headers = Object.fromEntries(
    Object.entries(item.headers).map(([name, value]) => [name, String(value)]),
  );
  const response = await fetch(item.uploadUrl, {
    method: item.method,
    headers,
    body: file,
    signal,
  });
  if (!response.ok) throw new StorageUploadError(item.fileName, response.status);
}

async function runLimited<T>(tasks: Array<() => Promise<T>>, limit: number): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const index = next++;
      results[index] = await tasks[index]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

const toUploadedMedia = <K extends UploadKind>(
  item: PresignedUpload,
  file: File,
): UploadedMedia<K> => ({
  mediaId: item.mediaId as UploadedMedia<K>['mediaId'],
  key: item.key,
  fileUrl: item.fileUrl,
  fileName: file.name,
});

export async function uploadFiles<K extends UploadKind>(
  kind: K,
  files: File[],
  options: UploadOptions = {},
): Promise<UploadedMedia<K>[]> {
  await assertUploadable(kind, files);
  const uploaded: UploadedMedia<K>[] = [];
  for (const batch of toUploadBatches(files, UPLOAD_KIND_RULES[kind].maxFiles)) {
    const presigned = await presignUploads(kind, batch, options);
    await runLimited(
      batch.map((file, index) => () => putToStorage(presigned[index], file, options)),
      PUT_CONCURRENCY,
    );
    uploaded.push(...presigned.map((item, index) => toUploadedMedia<K>(item, batch[index])));
  }
  return uploaded;
}

export const stageFiles = async (
  kind: UploadKind,
  files: File[],
  options: UploadOptions = {},
): Promise<StagedFileRefDto[]> =>
  (await uploadFiles(kind, files, options)).map(({ fileName, key }) => ({ fileName, key }));

export const uploadFile = async <K extends UploadKind>(
  kind: K,
  file: File,
  options: UploadOptions = {},
): Promise<UploadedMedia<K>> => (await uploadFiles(kind, [file], options))[0];
