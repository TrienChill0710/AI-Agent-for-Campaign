import { describe, expect, it } from 'vitest';
import { signedFile } from '@/test-utils/uploadFiles';
import {
  acceptFor,
  assertUploadable,
  contentMatchesExtension,
  extensionOfContentType,
  rejectUploadFile,
  screenFilesForKind,
  UploadValidationError,
  uploadRejectionMessage,
  uploadRule,
  validateUploadFile,
} from '@/utils/uploadValidation.util';

const MB = 1024 * 1024;

describe('uploadRule', () => {
  it('narrows the kind rule and never widens it', () => {
    expect(uploadRule('image', { extensions: ['png', 'gif'], maxSize: 2 * MB })).toEqual({
      extensions: ['png'],
      maxSize: 2 * MB,
    });
    expect(uploadRule('image', { maxSize: 99 * MB }).maxSize).toBe(10 * MB);
  });

  it('builds the picker accept from extensions and their content types', () => {
    expect(acceptFor('font')).toBe('.ttf,font/ttf,.otf,font/otf');
    expect(acceptFor('image', { extensions: ['jpg', 'jpeg'] })).toBe('.jpg,image/jpeg,.jpeg');
  });

  it('maps a content type back to an extension', () => {
    expect(extensionOfContentType('image/jpeg')).toBe('jpg');
    expect(extensionOfContentType('image/gif')).toBeUndefined();
  });
});

describe('rejectUploadFile', () => {
  it('checks extension, emptiness and size against the rule', () => {
    expect(rejectUploadFile('vector', signedFile('a.png'))).toBe('format');
    expect(rejectUploadFile('image', new File([], 'a.png'))).toBe('empty');
    expect(rejectUploadFile('psd', signedFile('a.psd', { size: 50 * MB + 1 }))).toBe('size');
    expect(rejectUploadFile('psd', signedFile('A.PSD'))).toBeNull();
  });

  it('ignores the browser-reported MIME type', () => {
    expect(rejectUploadFile('image', signedFile('a.png', { type: '' }))).toBeNull();
    expect(rejectUploadFile('image', signedFile('a.exe', { type: 'image/png' }))).toBe('format');
  });
});

describe('contentMatchesExtension', () => {
  it.each([
    'png',
    'jpg',
    'jpeg',
    'webp',
    'psd',
    'ttf',
    'otf',
    'svg',
  ])('accepts a real %s body', async (extension) => {
    await expect(contentMatchesExtension(signedFile(`a.${extension}`))).resolves.toBe(true);
  });

  it('rejects a body that does not carry the signature of its extension', async () => {
    await expect(
      contentMatchesExtension(new File(['hello'], 'a.png', { type: 'image/png' })),
    ).resolves.toBe(false);
    await expect(
      contentMatchesExtension(new File(['<html></html>'], 'a.svg', { type: 'image/svg+xml' })),
    ).resolves.toBe(false);
  });

  it('accepts an svg with a BOM, xml prolog or comment first', async () => {
    const prolog = '﻿<?xml version="1.0"?>\n<!-- made by hand -->\n<svg/>';
    await expect(contentMatchesExtension(new File([prolog], 'a.svg'))).resolves.toBe(true);
  });

  it('rejects markup that only looks like a document, unless the svg tag may sit past the head', async () => {
    const html = '<!DOCTYPE html>\n<html><body><svg></svg></body></html>';
    await expect(contentMatchesExtension(new File([html], 'a.svg'))).resolves.toBe(false);

    const longComment = `<?xml version="1.0"?>\n<!-- ${'x'.repeat(9000)} -->\n<svg/>`;
    await expect(contentMatchesExtension(new File([longComment], 'a.svg'))).resolves.toBe(true);

    const longHtml = `<?xml version="1.0"?>\n<html><body>${'x'.repeat(9000)}</body></html>`;
    await expect(contentMatchesExtension(new File([longHtml], 'a.svg'))).resolves.toBe(false);
  });

  it('accepts every sfnt flavour for both font extensions', async () => {
    await expect(contentMatchesExtension(new File(['OTTO'], 'a.ttf'))).resolves.toBe(true);
    await expect(contentMatchesExtension(new File(['true'], 'a.otf'))).resolves.toBe(true);
  });
});

describe('validateUploadFile and screenFilesForKind', () => {
  it('reports content mismatch only after the cheap checks pass', async () => {
    await expect(validateUploadFile('image', new File(['nope'], 'a.png'))).resolves.toBe('content');
    await expect(validateUploadFile('image', new File(['nope'], 'a.bmp'))).resolves.toBe('format');
  });

  it('splits a pick into valid and rejected with a reason each', async () => {
    const good = signedFile('a.png');
    const wrong = signedFile('b.svg');
    const fake = new File(['x'], 'c.png');

    await expect(
      screenFilesForKind('image', [good, wrong, fake], { extensions: ['png'] }),
    ).resolves.toEqual({
      valid: [good],
      rejected: [
        { file: wrong, reason: 'format' },
        { file: fake, reason: 'content' },
      ],
    });
  });

  it('words the messages from the narrowed rule', () => {
    expect(uploadRejectionMessage('image', 'format', { extensions: ['png', 'jpg', 'jpeg'] })).toBe(
      'Only PNG and JPG files are supported',
    );
    expect(uploadRejectionMessage('image', 'format')).toBe(
      'Only PNG, JPG, WEBP, and SVG files are supported',
    );
    expect(uploadRejectionMessage('image', 'size', { maxSize: 5 * MB })).toBe(
      'File size exceeds 5MB limit',
    );
  });
});

describe('assertUploadable', () => {
  it('passes a valid batch and throws on the first rejected file', async () => {
    await expect(
      assertUploadable('font', [signedFile('a.ttf'), signedFile('b.otf')]),
    ).resolves.toBeUndefined();

    const error = await assertUploadable('font', [signedFile('a.ttf'), signedFile('b.png')]).catch(
      (caught) => caught,
    );
    expect(error).toBeInstanceOf(UploadValidationError);
    expect(error).toMatchObject({
      fileName: 'b.png',
      reason: 'format',
      message: 'b.png: Only TTF and OTF files are supported',
    });
  });
});

describe('plugin uploads', () => {
  it('accepts a JavaScript bundle, which has no binary signature to check', async () => {
    const bundle = new File(['var plugin = {};'], 'plugin.js');

    await expect(validateUploadFile('plugin_bundle', bundle)).resolves.toBeNull();
  });

  it('words a limit under 1 MB in KB', () => {
    expect(uploadRejectionMessage('plugin_icon', 'size')).toBe('File size exceeds 256KB limit');
  });
});
