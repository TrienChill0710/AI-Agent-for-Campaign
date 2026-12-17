import type { CSSProperties, ReactElement } from 'react';

interface CanvasDotsProps {
  className?: string;
  style?: CSSProperties;
}

export default function CanvasDots({ className = '', style }: CanvasDotsProps): ReactElement {
  return (
    <div
      aria-hidden
      className={`canvas-dots pointer-events-none absolute inset-0 ${className}`}
      style={style}
    />
  );
}
