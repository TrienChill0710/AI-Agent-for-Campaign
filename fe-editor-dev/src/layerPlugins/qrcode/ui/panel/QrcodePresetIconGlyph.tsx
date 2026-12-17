import type React from 'react';
import { toSvgPathData } from '@makeit-pod/core/artwork/engines/path/serialize';
import { presetIconUnitPath } from '@makeit-pod/core/artwork/layers/qrcode/engine/preset-icon-paths';
import type { QrPresetIcon } from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';

const PRESET_PATH_DATA = new Map<QrPresetIcon, string>();

function presetPathData(preset: QrPresetIcon): string {
  let d = PRESET_PATH_DATA.get(preset);
  if (!d) {
    d = toSvgPathData(presetIconUnitPath(preset), 4);
    PRESET_PATH_DATA.set(preset, d);
  }
  return d;
}

/** A preset centre icon drawn from the same outline the baker paints. */
export default function QrcodePresetIconGlyph({
  preset,
  size,
  color = 'var(--background-neutral-medium)',
}: {
  preset: QrPresetIcon;
  size: number;
  color?: string;
}): React.ReactElement {
  return (
    <svg width={size} height={size} viewBox='0 0 1 1' aria-hidden='true'>
      <path d={presetPathData(preset)} fill={color} />
    </svg>
  );
}
