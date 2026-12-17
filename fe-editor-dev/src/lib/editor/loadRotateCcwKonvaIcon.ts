import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RotateCcw } from 'lucide-react';

let cached: HTMLImageElement | null = null;
const pending: (() => void)[] = [];

export function getRotateCcwKonvaIcon(): HTMLImageElement | null {
  return cached;
}

export function loadRotateCcwKonvaIcon(onLoad: () => void): HTMLImageElement | null {
  if (cached) {
    onLoad();
    return cached;
  }
  pending.push(onLoad);
  if (pending.length === 1) {
    const markup = renderToStaticMarkup(
      createElement(RotateCcw, {
        width: 16,
        height: 16,
        color: '#52525B',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }),
    );
    const img = new Image();
    img.onload = () => {
      cached = img;
      for (const cb of pending) cb();
      pending.length = 0;
    };
    img.src = `data:image/svg+xml,${encodeURIComponent(markup)}`;
  }
  return null;
}
