import { EMPTY_PALETTE_FILL, paletteFillStyle } from '@/utils/paletteFill.util';

/** The design stops at five stripes; a longer palette shows its first five. */
const MAX_STRIPES = 5;

/** Figma's 202 palette card. */
const CARD = { padding: '12px', gap: '4px', radius: '8px', checker: 12 };

/** Figma's 94.5 folder tile, which keeps its own smaller measures. */
export const PALETTE_TILE = { padding: '5px', gap: '1.7px', radius: '3.4px', checker: 6 };

/** The 36px picture inside a thumbnail badge. */
export const PALETTE_BADGE = { padding: '0px', gap: '1px', radius: '2px', checker: 8 };

/** The info panel's framed box, which brings its own padding. */
export const PALETTE_PANEL = { padding: '0px', gap: '4px', radius: '8px', checker: 24 };

export const PALETTE_SEARCH = { padding: '5.94%', gap: '1.98%', radius: '3.96%', checker: 6 };

/** A search row's 56px palette box. Scaled card ratios round the gap to ~1px, which two light stripes swallow. */
export const PALETTE_SEARCH_ROW = { padding: '4px', gap: '2px', radius: '3px', checker: 6 };

/** `checker` is the checkerboard period (px) behind a translucent colour, per Figma 4913:50384. */
interface PaletteStripesProps {
  /** Hex values, or the URLs of swatch images when they come from the API. */
  colors: string[];
  /** The card's own measures by default; a folder tile passes PALETTE_TILE. */
  size?: { padding: string; gap: string; radius: string; checker?: number };
}

/** A palette thumbnail: one full-height stripe per colour, sharing the width. */
export default function PaletteStripes({ colors, size = CARD }: PaletteStripesProps) {
  const stripes = colors.slice(0, MAX_STRIPES);
  const shown = stripes.length ? stripes : [null];

  return (
    <div className='absolute inset-0 flex' style={{ padding: size.padding, gap: size.gap }}>
      {shown.map((color, index) => (
        <div
          key={`${color ?? 'empty'}-${index}`}
          className='min-w-0 flex-1'
          style={{
            borderRadius: size.radius,
            ...(color ? paletteFillStyle(color, size.checker) : EMPTY_PALETTE_FILL),
          }}
        />
      ))}
    </div>
  );
}

export const paletteFolderTiles = (
  key: number | string,
  colorCodes: string[][] | undefined,
  size = PALETTE_TILE,
) => {
  const palettes = (colorCodes ?? []).slice(0, 3).filter((colors) => colors.length);
  return palettes.length
    ? palettes.map((colors, index) => (
        <PaletteStripes key={`${key}-${index}`} colors={colors} size={size} />
      ))
    : undefined;
};
