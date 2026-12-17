'use client';

import { useEffect, useRef, useState } from 'react';
import { parseColorInput } from '@/lib/editor/color';

interface ColorFieldProps {
  hex: string;
  opacity: number;
  onHexChange: (hex: string) => void;
  onOpacityChange: (opacity: number) => void;
  onClick?: () => void;
  isActive?: boolean;
  invalidMessage?: string;
  onValidityChange?: (isValid: boolean) => void;
  strictHex?: boolean;
}

const isShortHex = (raw: string) => /^#?[0-9A-Fa-f]{3}$/.test(raw.trim());
const isAcceptedInput = (raw: string) => parseColorInput(raw) !== null && !isShortHex(raw);
const isFullHex = (raw: string) => /^[0-9A-F]{6}$/.test(raw);

export const ColorField: React.FC<ColorFieldProps> = ({
  hex,
  opacity,
  onHexChange,
  onOpacityChange,
  onClick,
  isActive,
  invalidMessage,
  onValidityChange,
  strictHex = false,
}) => {
  const [hexInput, setHexInput] = useState(hex.replace('#', '').toUpperCase());
  const [opacityInput, setOpacityInput] = useState<string | null>(null);
  const isInvalid = invalidMessage !== undefined && !isAcceptedInput(hexInput);

  useEffect(() => {
    setHexInput(hex.replace('#', '').toUpperCase());
  }, [hex]);

  const reportValidity = useRef(onValidityChange);
  reportValidity.current = onValidityChange;
  useEffect(() => {
    reportValidity.current?.(!isInvalid);
  }, [isInvalid]);

  const handleSubmit = () => {
    if (strictHex) {
      if (!isFullHex(hexInput)) setHexInput(hex.replace('#', '').toUpperCase());
      return;
    }
    const parsed = parseColorInput(hexInput);
    if (parsed && !isInvalid) {
      onHexChange(parsed.hex);
      if (parsed.opacity !== undefined) onOpacityChange(parsed.opacity);
      setHexInput(parsed.hex.replace('#', '').toUpperCase());
    } else if (invalidMessage === undefined) {
      setHexInput(hex.replace('#', '').toUpperCase());
    }
  };

  const borderClass = isInvalid
    ? 'border-(--content-danger-default)'
    : isActive
      ? 'border-(--border-primary-default)'
      : 'border-(--border-neutral-light)';

  return (
    <div className='flex flex-col gap-1'>
      <div
        className={`flex items-center gap-3 rounded-xl border px-2 py-2 cursor-pointer transition-colors ${borderClass}`}
        onClick={onClick}
      >
        <div className='flex min-w-0 flex-1 items-center gap-2'>
          <div
            className='w-5 h-5 rounded shrink-0 border border-(--border-neutral-light)'
            style={{ backgroundColor: hex }}
          />
          <div className='flex min-w-0 flex-1 items-center gap-0.5'>
            <span className='text-sm font-normal text-(--content-neutral-strong)'>#</span>
            <input
              type='text'
              value={hexInput}
              aria-invalid={isInvalid || undefined}
              maxLength={strictHex ? 6 : undefined}
              onChange={(e) => {
                const next = strictHex
                  ? e.target.value
                      .toUpperCase()
                      .replace(/[^0-9A-F]/g, '')
                      .slice(0, 6)
                  : e.target.value.toUpperCase();
                setHexInput(next);
                if (strictHex && isFullHex(next) && `#${next}` !== hex.toUpperCase()) {
                  onHexChange(`#${next}`);
                }
              }}
              onBlur={handleSubmit}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              onClick={(e) => e.stopPropagation()}
              className='text-sm font-normal text-(--content-neutral-strong) bg-transparent outline-none min-w-0 flex-1'
            />
          </div>
        </div>
        <div className='w-px h-5 bg-(--border-neutral-light)' />
        <div className='flex items-center gap-0'>
          <input
            type='number'
            value={opacityInput ?? opacity}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '');
              if (!digits) return setOpacityInput('');
              const next = Math.min(100, Number(digits));
              setOpacityInput(String(next));
              onOpacityChange(next);
            }}
            onBlur={() => setOpacityInput(null)}
            onClick={(e) => e.stopPropagation()}
            className='text-sm font-normal text-(--content-neutral-medium) bg-transparent outline-none w-8 text-right [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none' // design-allow-arbitrary: number input needs spinner reset for consistent editor UI
            min={0}
            max={100}
          />
          <span className='text-sm font-normal text-(--content-neutral-medium)'>%</span>
        </div>
      </div>
      {isInvalid && (
        <p role='alert' className='m-0 t12-regular text-(--content-danger-default)'>
          {invalidMessage}
        </p>
      )}
    </div>
  );
};
