export function hexToRgba(hex: string, opacity: number) {
  const clean = hex.replace('#', '').padEnd(6, '0');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return { r, g, b, a: opacity / 100 };
}

export function rgbaToHex(r: number, g: number, b: number) {
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

export function normalizeHex(raw: string): string | null {
  const cleaned = raw.replace('#', '');
  if (/^[0-9A-Fa-f]{3}$/.test(cleaned)) {
    return `#${cleaned
      .split('')
      .map((c) => c + c)
      .join('')}`;
  }
  if (/^[0-9A-Fa-f]{6}$/.test(cleaned)) {
    return `#${cleaned}`;
  }
  return null;
}

export const clampByte = (n: number) => Math.max(0, Math.min(255, Math.round(n)));

export function namedColorToHex(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#000000';
  ctx.fillStyle = name;
  const first = ctx.fillStyle;
  ctx.fillStyle = '#ffffff';
  ctx.fillStyle = name;
  if (first !== ctx.fillStyle) return null;
  return first.startsWith('#') ? first.toUpperCase() : null;
}

export function parseColorInput(raw: string): { hex: string; opacity?: number } | null {
  const input = raw.trim();
  if (!input) return null;

  const rgbaMatch = input.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+%?)\s*)?\)$/i,
  );
  if (rgbaMatch) {
    const hex = rgbaToHex(
      clampByte(Number(rgbaMatch[1])),
      clampByte(Number(rgbaMatch[2])),
      clampByte(Number(rgbaMatch[3])),
    );
    const alphaRaw = rgbaMatch[4];
    if (alphaRaw === undefined) return { hex };
    const alpha = alphaRaw.endsWith('%') ? Number(alphaRaw.slice(0, -1)) / 100 : Number(alphaRaw);
    return { hex, opacity: Math.round(Math.max(0, Math.min(1, alpha)) * 100) };
  }

  const hex = normalizeHex(input);
  if (hex) return { hex };

  const named = namedColorToHex(input.toLowerCase());
  if (named) return { hex: named };

  return null;
}
