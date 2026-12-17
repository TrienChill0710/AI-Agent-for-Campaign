import { describe, expect, it } from 'vitest';
import { assetUploadFormats } from '@/constants/assets.constant';
import { signedFile } from '@/test-utils/uploadFiles';
import { rejectedUploadRows, screenAssetUpload } from '@/utils/assetUpload.util';
import { CONTENT_MISMATCH_MESSAGE } from '@/utils/uploadValidation.util';

const renamedText = (name: string, type: string) =>
  new File(['just some text, not a picture'], name, { type });

describe('screenAssetUpload', () => {
  it('passes files whose content matches their extension', async () => {
    const files = [
      signedFile('a.png'),
      signedFile('b.jpg'),
      signedFile('c.webp'),
      signedFile('d.svg'),
    ];
    const { valid, failed, error } = await screenAssetUpload(files, assetUploadFormats.clipart);

    expect(valid).toEqual(files);
    expect(failed).toEqual([]);
    expect(error).toBeUndefined();
  });

  it('drops a renamed text file and still uploads the real pictures', async () => {
    const fake = renamedText('fake.png', 'image/png');
    const real = signedFile('real.png');
    const { valid, failed } = await screenAssetUpload([fake, real], assetUploadFormats.pattern);

    expect(valid).toEqual([real]);
    expect(failed).toEqual([fake]);
  });

  it('refuses a pick made only of disguised files with one message', async () => {
    const { valid, error } = await screenAssetUpload(
      [renamedText('x.svg', 'image/svg+xml')],
      assetUploadFormats.vector,
    );

    expect(valid).toEqual([]);
    expect(error).toBe(CONTENT_MISMATCH_MESSAGE);
  });

  it('reports a disguised folder pick as an empty folder', async () => {
    const { error } = await screenAssetUpload(
      [renamedText('f.ttf', 'font/ttf')],
      assetUploadFormats.font,
      { fromFolder: true },
    );

    expect(error).toBe(assetUploadFormats.font.emptyFolderMessage);
  });

  it('leaves the drop to the partial-upload message when the module has one', async () => {
    const partial = Object.values(assetUploadFormats).find((format) => 'partialMessage' in format);
    if (!partial) return;
    const extension = partial.extensions[0];
    const { error, failed } = await screenAssetUpload(
      [renamedText(`bad${extension}`, ''), signedFile(`good${extension}`)],
      partial,
    );

    expect(failed).toHaveLength(1);
    expect(error).toBeUndefined();
  });

  it('ignores the system files a folder pick lists along with the pictures', async () => {
    const pictures = [signedFile('a.png'), signedFile('b.jpg')];
    const system = [
      new File(['x'], '.DS_Store'),
      new File(['x'], 'Thumbs.db'),
      new File(['x'], '._a.png'),
    ];
    const { valid, failed, error } = await screenAssetUpload(
      [...pictures, ...system],
      assetUploadFormats.character,
      { fromFolder: true },
    );

    expect(valid).toEqual(pictures);
    expect(failed).toEqual([]);
    expect(error).toBeUndefined();
  });

  it('reports a folder holding only system files as an empty folder', async () => {
    const { valid, error } = await screenAssetUpload(
      [new File(['x'], '.DS_Store')],
      assetUploadFormats.character,
      { fromFolder: true },
    );

    expect(valid).toEqual([]);
    expect(error).toBe(assetUploadFormats.character.emptyFolderMessage);
  });

  it('still rejects an unsupported file picked on its own', async () => {
    const { valid, error } = await screenAssetUpload(
      [new File(['x'], 'notes.txt')],
      assetUploadFormats.character,
    );

    expect(valid).toEqual([]);
    expect(error).toBe(assetUploadFormats.character.invalidMessage);
  });
});

describe('rejectedUploadRows', () => {
  it('words each refusal as the progress panel does', async () => {
    const tooBig = new File([new Uint8Array(11 * 1024 * 1024)], 'big.png', { type: 'image/png' });
    const { rejected } = await screenAssetUpload(
      [
        new File(['x'], 'notes.txt'),
        tooBig,
        renamedText('fake.png', 'image/png'),
        signedFile('ok.png'),
      ],
      assetUploadFormats.clipart,
    );

    expect(
      rejectedUploadRows(rejected, assetUploadFormats.clipart).map((row) => row.reason),
    ).toEqual(['Unsupported file format', 'File size exceeds 10 MB', 'Unable to read file']);
  });
});
