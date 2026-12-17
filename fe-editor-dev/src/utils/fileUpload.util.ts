import { BULK_UPLOAD_LIMIT } from '@/constants/upload.constant';

export const removeFileExtension = (filename: string): string => {
  const lastDotIndex = filename.lastIndexOf('.');
  if (lastDotIndex === -1 || lastDotIndex === 0) return filename;
  return filename.substring(0, lastDotIndex);
};

export function toUploadBatches<T>(items: T[], size = BULK_UPLOAD_LIMIT): T[][] {
  const batches: T[][] = [];
  for (let start = 0; start < items.length; start += size) {
    batches.push(items.slice(start, start + size));
  }
  return batches;
}

const fileOf = (entry: FileSystemFileEntry) => new Promise<File>((resolve) => entry.file(resolve));

/** Files read from a dropped folder have no relative path of their own, unlike picked ones. */
const withRelativePath = (file: File, path: string) => {
  Object.defineProperty(file, 'webkitRelativePath', { value: path, configurable: true });
  return file;
};

/** A directory hands its entries back in batches, so it is read until a batch comes back empty. */
const readAllEntries = (reader: FileSystemDirectoryReader) =>
  new Promise<FileSystemEntry[]>((resolve) => {
    const entries: FileSystemEntry[] = [];
    const readBatch = () =>
      reader.readEntries((batch) => {
        if (batch.length === 0) return resolve(entries);
        entries.push(...batch);
        readBatch();
      });
    readBatch();
  });

async function filesUnder(entry: FileSystemEntry, keepPaths: boolean): Promise<File[]> {
  if (entry.isFile) {
    const file = await fileOf(entry as FileSystemFileEntry);
    const path = entry.fullPath.replace(/^\//, '');
    return [keepPaths && path.includes('/') ? withRelativePath(file, path) : file];
  }
  if (!entry.isDirectory) return [];

  const children = await readAllEntries((entry as FileSystemDirectoryEntry).createReader());
  const nested: File[][] = [];
  for (const child of children) nested.push(await filesUnder(child, keepPaths));
  return nested.flat();
}

/**
 * Every file in a drop, including those inside folders dropped with it.
 * `keepPaths` gives the ones from a folder their relative path, as a folder picker would.
 */
export async function filesFromDrop(
  dataTransfer: DataTransfer,
  { keepPaths = false }: { keepPaths?: boolean } = {},
): Promise<File[]> {
  const entries: FileSystemEntry[] = [];
  for (let index = 0; index < dataTransfer.items.length; index++) {
    const entry = dataTransfer.items[index].webkitGetAsEntry?.();
    if (entry) entries.push(entry);
  }
  if (entries.length === 0) return Array.from(dataTransfer.files);

  const files: File[] = [];
  for (const entry of entries) files.push(...(await filesUnder(entry, keepPaths)));
  return files;
}
