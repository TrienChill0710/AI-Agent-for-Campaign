'use client';

import type React from 'react';
import SolidColorPickerField from '@/components/artwork/editor/panels/shared/SolidColorPickerField';
import TilePickerSection from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerSection';
import type { TilePickerGroupProps } from '@/components/artwork/editor/panels/shared/tilePicker/useTilePickerGroup';
import type { QrStyle } from '@makeit-pod/core/artwork/layers/qrcode/engine/types';
import QrcodeStyleTile, { type QrcodeStyleGroup } from './picker/QrcodeStyleTile';
import type { TilePickerOption } from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerSection';

/**
 * "Style + colour" section shared by Dot, Corner border and Corner dot: the field opens a
 * docked tile picker (QR tile previews, per-group "recently used"), the row below it the
 * colour panel. Open state is owned by the tab, so one style picker is open at a time.
 */
export default function QrcodeStyleSection<T extends string>({
  group,
  value,
  onChange,
  ...section
}: TilePickerGroupProps & {
  title: string;
  pickerTitle: string;
  allTitle: string;
  group: QrcodeStyleGroup;
  options: TilePickerOption<T>[];
  value: QrStyle<T>;
  onChange: (patch: Partial<QrStyle<T>>) => void;
}): React.ReactElement {
  return (
    <TilePickerSection
      {...section}
      value={value.type}
      onChange={(type) => onChange({ type })}
      renderTile={(style) => <QrcodeStyleTile group={group} style={style} />}
    >
      <SolidColorPickerField color={value.color} opacity={value.opacity} onChange={onChange} />
    </TilePickerSection>
  );
}
