'use client';

import { Circle } from 'lucide-react';
import type React from 'react';
import Divider from '@/components/common/Divider';
import PresetPanelHeader from '@/components/artwork/editor/panels/presets/shared/PresetPanelHeader';
import Button from '@/components/system/Button/Button';
import Text from '@/components/system/Text/Text';

interface TemplateInsertPanelProps {
  /** Panel header, e.g. "Word Search"; the section is labelled "`title` presets". */
  title: string;
  /** CTA that inserts a default layer, e.g. "Add word search". */
  addLabel: string;
  onAdd: () => void;
  onClose: () => void;
  /** The template grid. */
  children: React.ReactNode;
}

/**
 * Element insert panel of a kind with templates: a CTA inserting a default layer, then the
 * "Template" grid (Figma 14027:171874). Shared by Word Search and Word Cloud.
 */
export default function TemplateInsertPanel({
  title,
  addLabel,
  onAdd,
  onClose,
  children,
}: TemplateInsertPanelProps): React.ReactElement {
  return (
    <section
      className='editor-side-panel-height panel-width-260 flex flex-col overflow-hidden rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface)'
      data-panel
      aria-label={`${title} presets`}
    >
      <PresetPanelHeader title={title} onClose={onClose} />

      <div className='flex min-h-0 flex-1 flex-col gap-5 pt-5'>
        <div className='px-4'>
          <Button
            variant='fill'
            color='neutral'
            size='medium'
            onPress={() => onAdd()}
            icon='left'
            iconElement={<Circle className='size-5' aria-hidden='true' />}
            className='w-full justify-center'
            wrapperClassName='flex w-full'
          >
            {addLabel}
          </Button>
        </div>

        <Divider />

        <div className='flex min-h-0 flex-1 flex-col gap-4'>
          <div className='px-4'>
            <Text size='12' weight='semibold' color='muted'>
              Template
            </Text>
          </div>
          <div className='min-h-0 flex-1 overflow-y-auto px-4 pb-5'>{children}</div>
        </div>
      </div>
    </section>
  );
}
