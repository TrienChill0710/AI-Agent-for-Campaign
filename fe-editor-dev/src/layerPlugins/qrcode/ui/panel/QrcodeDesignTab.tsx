'use client';

import type React from 'react';
import { Fragment } from 'react';
import { SectionDivider } from '@/components/artwork/editor/panels/shared';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import { useTilePickerGroup } from '@/components/artwork/editor/panels/shared/tilePicker/useTilePickerGroup';
import { useQrcodeLayerActions } from '../useQrcodeLayerActions';
import type { QrcodeStyleGroup } from './picker/QrcodeStyleTile';
import QrcodeIconSection from './QrcodeIconSection';
import QrcodeLinkSection from './QrcodeLinkSection';
import QrcodeShapeSection from './QrcodeShapeSection';
import QrcodeStyleSection from './QrcodeStyleSection';
import QrcodeTransformSection from './QrcodeTransformSection';
import {
  QR_CORNER_BORDER_OPTIONS,
  QR_CORNER_DOT_OPTIONS,
  QR_DOT_OPTIONS,
} from './qrcodeStyleOptions';

export default function QrcodeDesignTab(): React.ReactElement {
  const { layer, setContent, updateStyle, setIcon } = useQrcodeLayerActions();
  // The panel stays mounted across selections: the hook closes a picker of another layer.
  const pickerGroup = useTilePickerGroup<QrcodeStyleGroup>('qrcode', layer?.id);
  const config = layer?.qrcode;
  if (!config || !layer) return <QrcodeTransformSection />;

  const picker = (group: QrcodeStyleGroup) => ({ group, ...pickerGroup(group) });

  return (
    <>
      <QrcodeTransformSection />
      {/* Keyed by layer so per-section state (link draft, icon picker) resets on selection. */}
      <Fragment key={layer.id}>
        <AppearancesSection />
        <SectionDivider />
        <QrcodeLinkSection
          key={`${layer.id}:${config.content}`}
          config={config}
          onGenerate={setContent}
        />
        <SectionDivider />
        <QrcodeIconSection icon={config.icon} content={config.content} onChange={setIcon} />
        <SectionDivider />
        <QrcodeShapeSection
          value={config.shape.type}
          onChange={(type) => updateStyle('shape', { type })}
        />
        <SectionDivider />
        <QrcodeStyleSection
          title='Dot'
          pickerTitle='Choose dot'
          allTitle='All dot'
          options={QR_DOT_OPTIONS}
          value={config.dots}
          onChange={(patch) => updateStyle('dots', patch)}
          {...picker('dots')}
        />
        <SectionDivider />
        <QrcodeStyleSection
          title='Corner border'
          pickerTitle='Choose corner'
          allTitle='All corner'
          options={QR_CORNER_BORDER_OPTIONS}
          value={config.outerCorner}
          onChange={(patch) => updateStyle('outerCorner', patch)}
          {...picker('outerCorner')}
        />
        <SectionDivider />
        <QrcodeStyleSection
          title='Corner dot'
          pickerTitle='Choose corner'
          allTitle='All corner'
          options={QR_CORNER_DOT_OPTIONS}
          value={config.innerCorner}
          onChange={(patch) => updateStyle('innerCorner', patch)}
          {...picker('innerCorner')}
        />
      </Fragment>
    </>
  );
}
