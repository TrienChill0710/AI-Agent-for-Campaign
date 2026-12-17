import { describe, expect, it } from 'vitest';
import { classifyImportFile } from '@/lib/artwork/fileImportValidation';

const file = (name: string, type = '') => new File(['x'], name, { type });

describe('classifyImportFile', () => {
  it.each([
    ['photo.png', 'image/png'],
    ['photo.jpg', 'image/jpeg'],
    ['photo.jpeg', 'image/jpeg'],
    ['PHOTO.PNG', 'image/png'],
  ])('treats %s as an image', (name, type) => {
    expect(classifyImportFile(file(name, type))).toBe('image');
  });

  it('falls back to the extension when the browser gives no type', () => {
    expect(classifyImportFile(file('photo.png'))).toBe('image');
    expect(classifyImportFile(file('logo.svg'))).toBe('vector');
  });

  it('treats an SVG as a vector', () => {
    expect(classifyImportFile(file('logo.svg', 'image/svg+xml'))).toBe('vector');
    expect(classifyImportFile(file('LOGO.SVG', 'image/svg+xml'))).toBe('vector');
  });

  it.each([
    ['notes.txt', 'text/plain'],
    ['clip.gif', 'image/gif'],
    ['photo.webp', 'image/webp'],
    ['archive.zip', 'application/zip'],
    ['logo.eps', 'application/postscript'],
    ['logo.ai', 'application/postscript'],
    ['logo.pdf', 'application/pdf'],
    ['folder', ''],
  ])('rejects %s', (name, type) => {
    expect(classifyImportFile(file(name, type))).toBeNull();
  });
});
