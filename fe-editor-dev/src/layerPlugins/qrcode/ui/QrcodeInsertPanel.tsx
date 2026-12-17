'use client';

import type React from 'react';
import QrcodeIcon from '@/assets/icons/layer/qrcode.svg';
import Divider from '@/components/common/Divider';
import type { ElementInsertPanelProps } from '@/components/artwork/editor/layers/layerUI';
import PresetPanelHeader from '@/components/artwork/editor/panels/presets/shared/PresetPanelHeader';
import Button from '@/components/system/Button/Button';
import Text from '@/components/system/Text/Text';

/** Placeholder tiles the design shows until QR templates have a data source. */
const TEMPLATE_PLACEHOLDERS = 10;

/**
 * "QR Code" insert panel opened from the Element menu: "Add a QR Code" inserts one (at the
 * same placement an Element card uses), then the template grid. Laid out like the Text panel.
 */
export default function QrcodeInsertPanel({
  onAdd,
  onClose,
}: ElementInsertPanelProps): React.ReactElement {
  return (
    <section
      className='editor-side-panel-height panel-width-260 flex flex-col overflow-hidden rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface)'
      data-panel
      aria-label='QR Code presets'
    >
      <PresetPanelHeader title='QR Code' onClose={onClose} />

      <div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto py-5'>
        <div className='px-4'>
          <Button
            variant='fill'
            color='neutral'
            size='medium'
            onPress={() => onAdd()}
            icon='left'
            iconElement={<QrcodeIcon className='size-5' aria-hidden='true' />}
            className='w-full justify-center'
            wrapperClassName='flex w-full'
          >
            Add a QR Code
          </Button>
        </div>

        <Divider />

        <div className='flex flex-col gap-4 px-4'>
          <Text size='12' weight='semibold' color='muted'>
            Template
          </Text>
          <div className='grid grid-cols-2 gap-2' aria-hidden='true'>
            {Array.from({ length: TEMPLATE_PLACEHOLDERS }, (_, index) => (
              <div
                key={index}
                className='aspect-square rounded-lg bg-(--background-neutral-light)'
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
