declare module 'opentype.js/dist/opentype.mjs' {
  export type PathCommand =
    | { type: 'M'; x: number; y: number }
    | { type: 'L'; x: number; y: number }
    | { type: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number }
    | { type: 'Q'; x1: number; y1: number; x: number; y: number }
    | { type: 'Z' };

  export interface Path {
    commands: PathCommand[];
  }

  export interface Glyph {
    index: number;
    advanceWidth?: number;
    unicodes?: number[];
    getPath(x?: number, y?: number, fontSize?: number): Path;
  }

  export interface Font {
    unitsPerEm: number;
    ascender: number;
    descender: number;
    stringToGlyphs(text: string): Glyph[];
    getKerningValue(leftGlyph: Glyph | number, rightGlyph: Glyph | number): number;
  }

  export function parse(
    buffer: ArrayBufferLike | Uint8Array,
    options?: Record<string, unknown>,
  ): Font;
}
