'use client';

import type React from 'react';
import { Fragment } from 'react';
import {
  PanelSection,
  SectionDivider,
  SectionToggleButton,
} from '@/components/artwork/editor/panels/shared';
import ArtworkLayerTransformSection from '@/components/artwork/editor/panels/shared/LayerTransformSection';
import SolidColorPickerField from '@/components/artwork/editor/panels/shared/SolidColorPickerField';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import { useTilePickerGroup } from '@/components/artwork/editor/panels/shared/tilePicker/useTilePickerGroup';
import Select from '@/components/system/Select/Select';
import { useSelectedArtworkTransformLayer } from '@/hooks/artwork/editor/useSelectedArtworkTransformLayer';
import { CalComponent, type CalStyle } from '../../data/engine/calendar.enum';
import type { CalendarConfig, CalendarGridConfig } from '../../data/schema';
import { useCalendarLayerActions } from '../useCalendarLayerActions';
import CalendarDateField from './CalendarDateField';
import {
  CalendarCheckmarkSection,
  CalendarWeekStartSection,
  CalendarWeekendSection,
} from './CalendarGridSections';
import { CalendarSelectItem } from './CalendarSelectItem';
import CalendarTextStyleSection from './CalendarTextStyleSection';
import { CAL_STYLE_OPTIONS } from './calendarOptions';

function CalendarStyleSection({
  config,
  onChange,
}: {
  config: CalendarConfig;
  onChange: (style: CalStyle) => void;
}): React.ReactElement {
  return (
    <PanelSection title='Style'>
      <div onPointerDown={stopCanvasPointerDown}>
        <Select
          aria-label='Style'
          selectedKey={config.style}
          onSelectionChange={(key) => key && onChange(key as CalStyle)}
          className='w-full!'
          triggerClassName='h-9!'
          valueClassName='t12-regular!'
        >
          {CAL_STYLE_OPTIONS[config.component].map((option) => (
            <CalendarSelectItem key={option.value} id={option.value} label={option.label} />
          ))}
        </Select>
      </div>
    </PanelSection>
  );
}

function GridSections({
  config,
  grid,
  layerId,
  onTextChange,
  onGridChange,
}: {
  config: CalendarConfig;
  grid: CalendarGridConfig;
  layerId: string;
  onTextChange: (text: Partial<CalendarConfig['text']>) => void;
  onGridChange: (patch: Partial<CalendarGridConfig>) => void;
}): React.ReactElement {
  const pickerGroup = useTilePickerGroup<'checkmark'>('calendar', layerId);
  const { weekText } = grid;

  return (
    <>
      <CalendarWeekStartSection
        value={grid.weekStart}
        onChange={(weekStart) => onGridChange({ weekStart })}
      />
      <SectionDivider />
      <CalendarTextStyleSection
        title={weekText ? 'Date text' : 'Text style'}
        text={config.text}
        compact
        onChange={onTextChange}
      />
      <SectionDivider />
      {weekText ? (
        <CalendarTextStyleSection
          title='Week text'
          text={weekText}
          compact
          onChange={(patch) => onGridChange({ weekText: { ...weekText, ...patch } })}
        />
      ) : (
        <PanelSection
          title='Week text'
          expanded={false}
          onCollapsedClick={() => onGridChange({ weekText: { ...config.text } })}
          action={
            <SectionToggleButton
              expanded={false}
              label='Add week text'
              onClick={() => onGridChange({ weekText: { ...config.text } })}
            />
          }
        />
      )}
      <SectionDivider />
      <CalendarCheckmarkSection
        checkmark={grid.checkmark}
        onChange={onGridChange}
        picker={pickerGroup('checkmark')}
      />
      <SectionDivider />
      <CalendarWeekendSection weekend={grid.weekend} onChange={onGridChange} />
    </>
  );
}

function CalendarLineSection({
  color,
  onChange,
}: {
  color: string;
  onChange: (color: string) => void;
}): React.ReactElement {
  return (
    <PanelSection title='Color'>
      <div onPointerDown={stopCanvasPointerDown}>
        <SolidColorPickerField
          color={color}
          opacity={100}
          solidRow
          onChange={(next) => next.color && onChange(next.color)}
        />
      </div>
    </PanelSection>
  );
}

export default function CalendarDesignTab(): React.ReactElement | null {
  const { layoutId, layer, patch, patchGrid } = useCalendarLayerActions();
  const { selectedLayoutId, selectedTransformLayer } = useSelectedArtworkTransformLayer(
    layoutId,
    layer,
  );
  if (!layer || !layoutId) return null;
  const config = layer.calendar;

  return (
    <>
      <ArtworkLayerTransformSection layoutId={selectedLayoutId} layer={selectedTransformLayer} />
      <Fragment key={layer.id}>
        <SectionDivider />
        {config.component === CalComponent.LINE ? (
          <CalendarLineSection
            color={config.text.color}
            onChange={(color) => patch({ text: { color } })}
          />
        ) : (
          <>
            <CalendarDateField value={config.date} onChange={(date) => patch({ date })} />
            <SectionDivider />
          </>
        )}
        {config.component === CalComponent.LINE ? null : config.grid ? (
          <GridSections
            config={config}
            grid={config.grid}
            layerId={layer.id}
            onTextChange={(text) => patch({ text })}
            onGridChange={patchGrid}
          />
        ) : (
          <>
            <CalendarStyleSection config={config} onChange={(style) => patch({ style })} />
            <SectionDivider />
            <CalendarTextStyleSection
              title='Text style'
              text={config.text}
              onChange={(text) => patch({ text })}
            />
          </>
        )}
      </Fragment>
    </>
  );
}
