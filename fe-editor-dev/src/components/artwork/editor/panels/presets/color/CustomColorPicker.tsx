'use client';

import type React from 'react';
import { useMemo, useState } from 'react';
import TextField from '@/components/system/TextField/TextField';
import { ColorArea } from '@/components/editor/panels/ColorPickerModal/ColorArea';
import { hexToRgba, parseColorInput, rgbaToHex } from '@/lib/editor/color';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';

const clampAlpha = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

export default function CustomColorPicker({
  color,
  onChange,
}: {
  color: ArtworkColor;
  onChange: (color: ArtworkColor) => void;
}): React.ReactElement {
  const alpha = color.alpha ?? 100;
  const rgba = useMemo(() => hexToRgba(color.hex, alpha), [color.hex, alpha]);
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [alphaDraft, setAlphaDraft] = useState<string | null>(null);
  const hexInput = hexDraft ?? color.hex.replace('#', '').toUpperCase();
  const alphaInput = alphaDraft ?? `${alpha}%`;

  const commitHex = () => {
    if (hexDraft === null) return;
    setHexDraft(null);
    const parsed = parseColorInput(hexInput);
    if (!parsed) return;
    onChange({ hex: parsed.hex.toUpperCase(), alpha: parsed.opacity ?? alpha });
  };

  const commitAlpha = () => {
    if (alphaDraft === null) return;
    setAlphaDraft(null);
    const value = Number.parseFloat(alphaInput.replace('%', ''));
    if (Number.isNaN(value)) return;
    onChange({ hex: color.hex, alpha: clampAlpha(value) });
  };

  return (
    <div className='color-picker-tall flex flex-col gap-2'>
      <ColorArea
        rgba={rgba}
        onChange={(next) =>
          onChange({
            hex: rgbaToHex(next.r, next.g, next.b).toUpperCase(),
            alpha: clampAlpha(next.a * 100),
          })
        }
        onColorChange={(hex) => onChange({ hex: hex.toUpperCase(), alpha })}
      />
      <div className='flex gap-1'>
        <TextField
          aria-label='Hex color'
          size='xs'
          placeholder='000000'
          value={hexInput}
          onChange={(value) => setHexDraft(value.toUpperCase())}
          onBlur={commitHex}
          onKeyDown={(event) => event.key === 'Enter' && commitHex()}
          className='min-w-0 flex-1'
        />
        <TextField
          aria-label='Opacity'
          size='xs'
          placeholder='100%'
          value={alphaInput}
          onChange={setAlphaDraft}
          onBlur={commitAlpha}
          onKeyDown={(event) => event.key === 'Enter' && commitAlpha()}
          className='min-w-0 flex-1'
        />
      </div>
    </div>
  );
}
