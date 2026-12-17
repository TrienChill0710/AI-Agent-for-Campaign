/**
 * Minimal type declarations for `potrace-js` (the package ships no types).
 * Only the surface we use is declared.
 */
declare module 'potrace-js' {
  export interface PotraceOptions {
    turnpolicy?: 'black' | 'white' | 'left' | 'right' | 'minority' | 'majority' | 'random';
    turdsize?: number;
    optcurve?: boolean;
    alphamax?: number;
    opttolerance?: number;
  }

  export interface PotracePathList {
    curve: {
      n: number;
      tag: Array<'CURVE' | 'CORNER'>;
      c: Array<{ x: number; y: number }>;
    };
  }

  export function traceImage(
    image: HTMLImageElement,
    options?: PotraceOptions,
  ): Promise<PotracePathList[]>;
  export function traceCanvas(
    canvas: HTMLCanvasElement,
    options?: PotraceOptions,
  ): Promise<PotracePathList[]>;
  export function traceBitmap(bitmap: unknown, options?: PotraceOptions): PotracePathList[];

  export function getSVG(
    pathList: PotracePathList[],
    size: number,
    opt_type?: 'curve' | 'fill',
  ): string;

  export const Bitmap: unknown;
}

declare module 'potrace-js/src/index.js' {
  export interface PotraceOptions {
    turnpolicy?: 'black' | 'white' | 'left' | 'right' | 'minority' | 'majority' | 'random';
    turdsize?: number;
    optcurve?: boolean;
    alphamax?: number;
    opttolerance?: number;
  }

  export interface PotracePathList {
    curve: {
      n: number;
      tag: Array<'CURVE' | 'CORNER'>;
      c: Array<{ x: number; y: number }>;
    };
  }

  export function traceImage(
    image: HTMLImageElement,
    options?: PotraceOptions,
  ): Promise<PotracePathList[]>;
  export function traceCanvas(
    canvas: HTMLCanvasElement,
    options?: PotraceOptions,
  ): Promise<PotracePathList[]>;
  export function traceBitmap(bitmap: unknown, options?: PotraceOptions): PotracePathList[];

  export function getSVG(
    pathList: PotracePathList[],
    size: number,
    opt_type?: 'curve' | 'fill',
  ): string;

  export const Bitmap: { new (width: number, height: number): { data: number[] } };
}

declare module 'potrace-js/src/Bitmap.js' {
  export default class Bitmap {
    constructor(width: number, height: number);
    data: number[];
  }
}
