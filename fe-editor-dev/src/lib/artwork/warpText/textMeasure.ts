import Konva from 'konva';

const widthCache = new Map<string, number>();
let konvaMeasurer: Konva.Text | null = null;
let currentFontKey = '';

export async function ensureFontsLoaded(fontFamily?: string): Promise<void> {
  if (typeof document === 'undefined') return;
  if (fontFamily && 'fonts' in document) {
    try {
      await document.fonts.load(`16px ${fontFamily}`);
    } catch {
      // ignore
    }
  }
  await document.fonts?.ready;
}

export function initKonvaMeasurer(fontSize: number, fontFamily: string): void {
  const key = `${fontSize}-${fontFamily}`;
  if (konvaMeasurer && currentFontKey === key) return;

  konvaMeasurer = new Konva.Text({
    fontSize,
    fontFamily,
    text: 'M',
  });
  currentFontKey = key;
  widthCache.clear();
}

export function measureCharacter(char: string, fontSize: number, fontFamily: string): number {
  initKonvaMeasurer(fontSize, fontFamily);

  const key = `${fontSize}:${fontFamily}:${char}`;
  const cached = widthCache.get(key);
  if (cached !== undefined) return cached;

  // biome-ignore lint/style/noNonNullAssertion: initKonvaMeasurer guarantees non-null
  konvaMeasurer!.text(char);
  // biome-ignore lint/style/noNonNullAssertion: same
  const width = konvaMeasurer!.getWidth();
  widthCache.set(key, width);
  return width;
}

export function measureCharHeight(fontSize: number, fontFamily: string): number {
  initKonvaMeasurer(fontSize, fontFamily);
  // biome-ignore lint/style/noNonNullAssertion: initKonvaMeasurer guarantees non-null
  return konvaMeasurer!.getHeight();
}

export function measureText(
  text: string,
  fontSize: number,
  fontFamily: string,
  letterSpacing: number,
): { widths: number[]; totalWidth: number } {
  const chars = Array.from(text);
  const widths = chars.map((c) => measureCharacter(c, fontSize, fontFamily));
  const totalWidth =
    widths.reduce((a, b) => a + b, 0) + letterSpacing * Math.max(0, chars.length - 1);

  return { widths, totalWidth };
}
