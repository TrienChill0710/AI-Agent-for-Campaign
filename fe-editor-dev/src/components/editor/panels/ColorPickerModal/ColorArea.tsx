'use client';

import { useEffect, useRef } from 'react';
import { RgbaColorPicker } from 'react-colorful';

type Rgba = { r: number; g: number; b: number; a: number };

interface ColorAreaProps {
  rgba: Rgba;
  onChange: (color: Rgba) => void;
  onColorChange: (hex: string) => void;
  onStartDrag?: () => void;
}

export const ColorArea: React.FC<ColorAreaProps> = ({
  rgba,
  onChange,
  onColorChange,
  onStartDrag,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isPressedRef = useRef(false);

  useEffect(() => {
    const release = () =>
      setTimeout(() => {
        isPressedRef.current = false;
      }, 0);
    window.addEventListener('pointerup', release);
    return () => window.removeEventListener('pointerup', release);
  }, []);

  const startDrag = () => {
    isPressedRef.current = true;
    onStartDrag?.();
  };

  const handleChange = (color: Rgba) => {
    const picker = containerRef.current?.querySelector('.react-colorful');
    if (!isPressedRef.current && !picker?.contains(document.activeElement)) return;
    onChange(color);
  };

  const handleEyedropper = () => {
    if ('EyeDropper' in window) {
      const eyeDropper = new (
        window as unknown as {
          EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> };
        }
      ).EyeDropper();
      eyeDropper
        .open()
        .then((result) => {
          onColorChange(result.sRGBHex);
        })
        .catch(() => {});
    }
  };

  return (
    <div
      ref={containerRef}
      className='color-picker-custom'
      onMouseDown={startDrag}
      onTouchStart={startDrag}
      onPointerDown={startDrag}
    >
      <RgbaColorPicker color={rgba} onChange={handleChange} />
      <div className='color-picker-eyedropper'>
        <button
          type='button'
          className='w-9 h-9 rounded-full flex items-center justify-center cursor-pointer hover:bg-(--background-neutral-subtle) transition-colors mt-3'
          onClick={handleEyedropper}
        >
          <span
            role='img'
            aria-label='Color picker'
            className='block size-5 bg-(--content-neutral-strong)'
            style={{
              maskImage: 'url(/images/mockup/color-picker.svg)',
              maskSize: '100% 100%',
              WebkitMaskImage: 'url(/images/mockup/color-picker.svg)',
              WebkitMaskSize: '100% 100%',
            }}
          />
        </button>
      </div>
    </div>
  );
};
