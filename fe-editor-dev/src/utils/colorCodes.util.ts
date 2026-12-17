import type { ColorCodeResponseDto } from '@/lib/api';

const isApiColorCode = (code: unknown): code is ColorCodeResponseDto =>
  typeof code === 'object' && code !== null && typeof (code as { hex?: unknown }).hex === 'string';

const alphaHex = (opacity: number) =>
  Math.round((Math.min(Math.max(opacity, 0), 100) / 100) * 255)
    .toString(16)
    .padStart(2, '0');

/** The API sends `{ hex, opacity }` (opacity 0-100); the palette views paint CSS colour strings. */
export const cssColorCode = (code: unknown): string => {
  if (!isApiColorCode(code)) return String(code);
  const { hex, opacity } = code;
  return opacity < 100 && /^#[0-9a-f]{6}$/i.test(hex) ? `${hex}${alphaHex(opacity)}` : hex;
};

type WithColorCodes = { colorCodes?: unknown; collections?: unknown };

export const withCssColorCodes = <T extends object>(record: T): T => {
  const { colorCodes } = record as WithColorCodes;
  return Array.isArray(colorCodes)
    ? {
        ...record,
        colorCodes: colorCodes.map((code) =>
          Array.isArray(code) ? code.map(cssColorCode) : cssColorCode(code),
        ),
      }
    : record;
};

export const libraryWithCssColorCodes = <T extends object>(library: T): T => {
  const withCodes = withCssColorCodes(library);
  const { collections } = withCodes as WithColorCodes;
  return Array.isArray(collections)
    ? { ...withCodes, collections: collections.map(withCssColorCodes) }
    : withCodes;
};
