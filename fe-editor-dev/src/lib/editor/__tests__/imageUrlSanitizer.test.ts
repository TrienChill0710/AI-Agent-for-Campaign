import { describe, expect, it } from 'vitest';
import { sanitizeImageUrl } from '../imageUrlSanitizer';

describe('sanitizeImageUrl', () => {
  it('accepts http(s) URLs', () => {
    expect(sanitizeImageUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
    expect(sanitizeImageUrl('http://localhost:3000/a.jpg')).toBe('http://localhost:3000/a.jpg');
  });

  it('accepts data:image/ URIs', () => {
    expect(sanitizeImageUrl('data:image/png;base64,xxx')).toBe('data:image/png;base64,xxx');
    expect(sanitizeImageUrl('data:image/svg+xml,<svg/>')).toBe('data:image/svg+xml,<svg/>');
  });

  it('passes null/undefined/empty through as undefined', () => {
    expect(sanitizeImageUrl(null)).toBeUndefined();
    expect(sanitizeImageUrl(undefined)).toBeUndefined();
    expect(sanitizeImageUrl('')).toBeUndefined();
  });

  it('rejects javascript: / file: / other schemes', () => {
    expect(sanitizeImageUrl('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeImageUrl('file:///etc/passwd')).toBeUndefined();
    expect(sanitizeImageUrl('blob:abc')).toBeUndefined();
    expect(sanitizeImageUrl('relative/path.png')).toBeUndefined();
    expect(sanitizeImageUrl('//cdn.example.com/a.png')).toBeUndefined();
  });
});
