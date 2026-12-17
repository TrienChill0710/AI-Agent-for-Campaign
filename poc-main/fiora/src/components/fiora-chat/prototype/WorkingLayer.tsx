import { type CSSProperties, useRef } from 'react';
import { PixelDissolve, rectQuad } from './PixelDissolve';

export function WorkingLayer({ style }: { style: CSSProperties }) {
  const bounds = useRef<HTMLDivElement>(null);
  return (
    <div ref={bounds} style={{ ...style, position: 'absolute', pointerEvents: 'none' }}>
      <PixelDissolve
        active
        getQuad={() => bounds.current && rectQuad(bounds.current)}
        outline={{ color: '#1188ff', width: 1.5 }}
        zIndex={10}
      />
    </div>
  );
}
