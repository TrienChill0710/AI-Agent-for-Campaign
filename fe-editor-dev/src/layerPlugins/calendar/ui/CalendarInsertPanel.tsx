'use client';

import { CalendarDays } from 'lucide-react';
import type React from 'react';
import Divider from '@/components/common/Divider';
import type { ElementInsertPanelProps } from '@/components/artwork/editor/layers/layerUI';
import PresetPanelHeader from '@/components/artwork/editor/panels/presets/shared/PresetPanelHeader';
import Button from '@/components/system/Button/Button';
import Text from '@/components/system/Text/Text';
import { CALENDAR_COMPONENT_LABELS } from '../data/defaults';
import { CalComponent } from '../data/engine/calendar.enum';
import { CALENDAR_TEMPLATES, DEFAULT_CALENDAR_TEMPLATE } from '../data/templates';

const SINGLE_COMPONENTS = [
  CalComponent.WEEKDAY,
  CalComponent.DAY,
  CalComponent.MONTH,
  CalComponent.YEAR,
] as const;

const TILE =
  'relative cursor-pointer overflow-hidden rounded-lg bg-(--background-neutral-light) transition-colors hover:bg-(--background-neutral-medium) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border-brand-default)';

const tileImage = (component: CalComponent) => `/images/artwork/calendar/elements/${component}.svg`;

function TilePreview({ component }: { component: CalComponent }): React.ReactElement {
  return (
    // biome-ignore lint/performance/noImgElement: static SVG tile preview (Figma export)
    <img
      src={tileImage(component)}
      alt=''
      draggable={false}
      className='pointer-events-none absolute inset-0 size-full'
    />
  );
}

export default function CalendarInsertPanel({
  onAdd,
  onClose,
}: ElementInsertPanelProps): React.ReactElement {
  return (
    <section
      className='editor-side-panel-height panel-width-260 flex flex-col overflow-hidden rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface)'
      data-panel
      aria-label='Calendar presets'
    >
      <PresetPanelHeader title='Calendar' onClose={onClose} />

      <div className='flex min-h-0 flex-1 flex-col overflow-y-auto'>
        <div className='px-4 py-5'>
          <Button
            variant='fill'
            color='neutral'
            size='medium'
            onPress={() => onAdd(DEFAULT_CALENDAR_TEMPLATE.id)}
            icon='left'
            iconElement={<CalendarDays className='size-5' aria-hidden='true' />}
            className='w-full justify-center'
            wrapperClassName='flex w-full'
          >
            Add a Calendar
          </Button>
        </div>

        <Divider />

        <div className='flex flex-col gap-4 px-4 py-5'>
          <Text size='12' weight='semibold' color='muted'>
            Element
          </Text>
          <div className='grid grid-cols-2 gap-3'>
            {SINGLE_COMPONENTS.map((component) => (
              <button
                key={component}
                type='button'
                onClick={() => onAdd(component)}
                className={`${TILE} aspect-square`}
              >
                <TilePreview component={component} />
                <span className='t12-medium absolute inset-x-0 bottom-2 text-center text-(--content-neutral-strong)'>
                  {CALENDAR_COMPONENT_LABELS[component]}
                </span>
              </button>
            ))}
            <button
              type='button'
              onClick={() => onAdd(CalComponent.GRID)}
              className={`${TILE} col-span-2 h-27`}
            >
              <TilePreview component={CalComponent.GRID} />
              <span className='t12-medium absolute top-1/2 left-4 -translate-y-1/2 text-(--content-neutral-strong)'>
                {CALENDAR_COMPONENT_LABELS[CalComponent.GRID]}
              </span>
            </button>
          </div>
        </div>

        <Divider />

        <div className='flex flex-col gap-4 px-4 py-5'>
          <Text size='12' weight='semibold' color='muted'>
            Template
          </Text>
          <div className='grid grid-cols-2 gap-3'>
            {CALENDAR_TEMPLATES.map((template) => (
              <button
                key={template.id}
                type='button'
                aria-label={template.name}
                title={template.name}
                onClick={() => onAdd(template.id)}
                className={`${TILE} flex aspect-square items-center justify-center`}
              >
                {/* biome-ignore lint/performance/noImgElement: static template preview (Figma export) */}
                <img
                  src={`/images/artwork/calendar/templates/${template.id}.png`}
                  alt=''
                  draggable={false}
                  className='pointer-events-none size-23'
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
