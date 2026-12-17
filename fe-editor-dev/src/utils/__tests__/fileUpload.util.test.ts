import { describe, expect, it } from 'vitest';
import { filesFromDrop, removeFileExtension, toUploadBatches } from '@/utils/fileUpload.util';

describe('removeFileExtension', () => {
  it('drops the last extension only', () => {
    expect(removeFileExtension('leaf.art.png')).toBe('leaf.art');
  });

  it('keeps a name with no extension, and a dot file', () => {
    expect(removeFileExtension('leaf')).toBe('leaf');
    expect(removeFileExtension('.hidden')).toBe('.hidden');
  });
});

describe('toUploadBatches', () => {
  it('splits into batches of the bulk limit, the last one short', () => {
    const batches = toUploadBatches(Array.from({ length: 45 }, (_, index) => index));

    expect(batches.map((batch) => batch.length)).toEqual([20, 20, 5]);
  });

  it('makes no batch for nothing', () => {
    expect(toUploadBatches([])).toEqual([]);
  });
});

describe('filesFromDrop paths', () => {
  const fileEntry = (fullPath: string, name: string): FileSystemEntry =>
    ({
      isFile: true,
      isDirectory: false,
      fullPath,
      file: (resolve: (file: File) => void) => resolve(new File(['x'], name)),
    }) as unknown as FileSystemEntry;

  const folderEntry = (name: string, children: FileSystemEntry[]): FileSystemEntry =>
    ({
      isFile: false,
      isDirectory: true,
      fullPath: `/${name}`,
      createReader: () => {
        let read = false;
        return {
          readEntries: (done: (batch: FileSystemEntry[]) => void) => {
            const batch = read ? [] : children;
            read = true;
            done(batch);
          },
        };
      },
    }) as unknown as FileSystemEntry;

  const dropOf = (...entries: FileSystemEntry[]) =>
    ({
      items: entries.map((entry) => ({ webkitGetAsEntry: () => entry })),
      files: [],
    }) as unknown as DataTransfer;

  it('gives files from a dropped folder their relative path when asked', async () => {
    const drop = dropOf(
      folderEntry('Tees', [fileEntry('/Tees/a.png', 'a.png')]),
      fileEntry('/b.png', 'b.png'),
    );

    const files = await filesFromDrop(drop, { keepPaths: true });

    expect(files.map((file) => file.webkitRelativePath || '')).toEqual(['Tees/a.png', '']);
  });

  it('leaves the paths out by default', async () => {
    const files = await filesFromDrop(
      dropOf(folderEntry('Tees', [fileEntry('/Tees/a.png', 'a.png')])),
    );

    expect(files[0].webkitRelativePath || '').toBe('');
  });
});
