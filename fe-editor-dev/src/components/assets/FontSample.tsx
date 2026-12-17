'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FONT_FILE_PATTERN } from '@/constants/assets.constant';

export const isFontUrl = (url?: string | null): url is string =>
  !!url && FONT_FILE_PATTERN.test(url);

const loadedFamilies = new Map<string, Promise<string | null>>();

const loadFamily = (url: string) => {
  let family = loadedFamilies.get(url);
  if (!family) {
    const name = `asset-font-${loadedFamilies.size}`;
    family = new FontFace(name, `url("${url}")`)
      .load()
      .then((face) => {
        document.fonts.add(face);
        return name;
      })
      .catch(() => null);
    loadedFamilies.set(url, family);
  }
  return family;
};

/** The sample drawn into a square PNG, so a font can be picked like any picture. */
export async function fontSampleImage(url: string, text = 'Aa', size = 512) {
  const family = await loadFamily(url);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!family || !context) return undefined;

  context.font = `${size / 2}px "${family}"`;
  const ink = context.measureText(text);
  const width = ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight;
  const height = ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent;
  const scale = Math.min((size * 0.8) / (width || 1), (size * 0.8) / (height || 1));

  context.translate(size / 2, size / 2);
  context.scale(scale, scale);
  context.fillStyle = '#18181b';
  context.fillText(
    text,
    (ink.actualBoundingBoxLeft - ink.actualBoundingBoxRight) / 2,
    (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2,
  );
  return canvas.toDataURL('image/png');
}

function useFontFamily(url: string) {
  const [state, setState] = useState<{ url: string; family: string | null } | null>(null);

  useEffect(() => {
    let isLive = true;
    loadFamily(url).then((family) => {
      if (isLive) setState({ url, family });
    });
    return () => {
      isLive = false;
    };
  }, [url]);

  return state?.url === url ? state : null;
}

interface FontSampleProps {
  url: string;
  text?: string;
  scale?: number;
}

export default function FontSample({ url, text = 'Aa', scale = 0.42 }: FontSampleProps) {
  const loaded = useFontFamily(url);
  const boxRef = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState({ scale: 1, x: 0, y: 0 });

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!loaded?.family || !box) return;
    const size = box.clientWidth * scale;
    const context = document.createElement('canvas').getContext('2d');
    if (!context || !size) return;
    context.font = `${size}px "${loaded.family}"`;
    const ink = context.measureText(text);
    const inkWidth = ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight;
    const inkHeight = ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent;
    const shrink = Math.min(
      1,
      (box.clientWidth * 0.8) / (inkWidth || 1),
      (box.clientHeight * 0.8) / (inkHeight || 1),
    );
    setFit({
      scale: shrink,
      x: (ink.width / 2 - (ink.actualBoundingBoxRight - ink.actualBoundingBoxLeft) / 2) * shrink,
      y:
        ((ink.fontBoundingBoxDescent - ink.fontBoundingBoxAscent) / 2 -
          (ink.actualBoundingBoxDescent - ink.actualBoundingBoxAscent) / 2) *
        shrink,
    });
  }, [loaded, scale, text]);

  return (
    <span
      ref={boxRef}
      className='@container absolute inset-0 flex items-center justify-center overflow-hidden'
    >
      <span
        className='whitespace-nowrap leading-none text-(--content-neutral-strong)'
        style={{
          fontSize: `${scale * 100}cqw`,
          fontFamily: loaded?.family ? `"${loaded.family}", sans-serif` : 'sans-serif',
          visibility: loaded ? 'visible' : 'hidden',
          transform: `translate(${fit.x}px, ${fit.y}px) scale(${fit.scale})`,
        }}
      >
        {text}
      </span>
    </span>
  );
}
