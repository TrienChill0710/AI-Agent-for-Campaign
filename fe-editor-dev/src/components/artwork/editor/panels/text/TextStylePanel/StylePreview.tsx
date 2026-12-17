import type React from 'react';

const MAX_PREVIEW_FONT_SIZE = 56;

export default function StylePreview({
  family,
  weight,
  fontSize = 20,
}: {
  family: string;
  weight: number;
  fontSize?: number;
}): React.ReactElement {
  const previewFontSize = Math.min(fontSize, MAX_PREVIEW_FONT_SIZE);
  return (
    <div
      className='mb-1 flex items-center justify-center rounded-xl bg-(--background-neutral-light)'
      style={{ height: 90 }}
    >
      <span
        style={{
          fontFamily: `'${family}', sans-serif`,
          fontWeight: weight,
          fontSize: previewFontSize,
        }}
        className='truncate px-4 text-(--content-neutral-strong)'
      >
        Hello World
      </span>
    </div>
  );
}
