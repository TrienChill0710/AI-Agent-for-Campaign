'use client';

import { Calendar, Shapes } from 'lucide-react';
import type React from 'react';
import { useRef } from 'react';
import { PanelSection, SectionToggleButton } from '@/components/artwork/editor/panels/shared';
import { SliderInputField } from '@/components/artwork/editor/panels/shared/SliderInputField';
import SolidColorPickerField from '@/components/artwork/editor/panels/shared/SolidColorPickerField';
import { stopCanvasPointerDown } from '@/components/artwork/editor/panels/shared/stopCanvasPointerDown';
import StyleTilePicker from '@/components/artwork/editor/panels/shared/tilePicker/StyleTilePicker';
import TilePickerTrigger from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerTrigger';
import type { TilePickerGroupProps } from '@/components/artwork/editor/panels/shared/tilePicker/useTilePickerGroup';
import Select from '@/components/system/Select/Select';
import { DEFAULT_CALENDAR_CHECKMARK, DEFAULT_CALENDAR_WEEKEND } from '../../data/defaults';
import type { CalCheckmarkShape, CalWeekStart, CalWeekday } from '../../data/engine/calendar.enum';
import type { CalendarCheckmark, CalendarGridConfig } from '../../data/schema';
import CalendarCheckmarkTile from './CalendarCheckmarkTile';
import { useCalendarCheckmarkUploads } from './useCalendarCheckmarkUploads';
import { CalendarCheckboxItem, CalendarSelectItem } from './CalendarSelectItem';
import {
  CAL_CHECKMARK_OPTIONS,
  CAL_WEEK_START_OPTIONS,
  CAL_WEEKDAY_OPTIONS,
  checkmarkLabel,
  weekdaysLabel,
} from './calendarOptions';

const OPAQUE = 100;
const SELECT_TRIGGER = 'h-9!';
const SELECT_VALUE = 't12-regular!';

type GridPatch = (patch: Partial<CalendarGridConfig>) => void;

export function CalendarWeekStartSection({
  value,
  onChange,
}: {
  value: CalWeekStart;
  onChange: (weekStart: CalWeekStart) => void;
}): React.ReactElement {
  return (
    <PanelSection title='Week start day'>
      <div onPointerDown={stopCanvasPointerDown}>
        <Select
          aria-label='Week start day'
          selectedKey={value}
          onSelectionChange={(key) => key && onChange(key as CalWeekStart)}
          startContent={<Calendar size={16} aria-hidden='true' />}
          className='w-full!'
          triggerClassName={SELECT_TRIGGER}
          valueClassName={SELECT_VALUE}
        >
          {CAL_WEEK_START_OPTIONS.map((option) => (
            <CalendarSelectItem key={option.value} id={option.value} label={option.label} />
          ))}
        </Select>
      </div>
    </PanelSection>
  );
}

function withShape(checkmark: CalendarCheckmark, shape: CalCheckmarkShape): CalendarCheckmark {
  const { upload: _upload, ...rest } = checkmark;
  return { ...rest, shape };
}

function CalendarCheckmarkFields({
  checkmark,
  onChange,
  picker,
}: {
  checkmark: CalendarCheckmark;
  onChange: (checkmark: CalendarCheckmark) => void;
  picker: TilePickerGroupProps;
}): React.ReactElement {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const uploads = useCalendarCheckmarkUploads(checkmark, onChange);
  const label = checkmark.upload
    ? checkmark.upload.name || 'Uploaded'
    : checkmarkLabel(checkmark.shape);

  return (
    <div className='flex flex-col gap-4' onPointerDown={stopCanvasPointerDown}>
      <div className='flex flex-col gap-2'>
        <TilePickerTrigger
          ref={triggerRef}
          ariaLabel='Checkmark'
          label={label}
          startContent={<Shapes size={16} aria-hidden='true' />}
          valueClassName={SELECT_VALUE}
          isOpen={picker.isPickerOpen}
          onToggle={() => picker.onPickerOpenChange(!picker.isPickerOpen)}
        />
        <SolidColorPickerField
          color={checkmark.color}
          opacity={OPAQUE}
          solidRow
          onChange={({ color }) => color && onChange({ ...checkmark, color })}
        />
      </div>
      <SliderInputField
        label='Size'
        value={checkmark.size}
        min={0}
        max={100}
        unit='%'
        revertWhenEmpty
        tight
        onChange={(size) => onChange({ ...checkmark, size })}
      />
      <StyleTilePicker
        isOpen={picker.isPickerOpen}
        triggerRef={triggerRef}
        title='Choose checkmark'
        allTitle='All patterns'
        storageKey={picker.storageKey}
        options={CAL_CHECKMARK_OPTIONS}
        value={checkmark.upload ? null : checkmark.shape}
        onChange={(shape) => onChange(withShape(checkmark, shape))}
        onClose={() => picker.onPickerOpenChange(false)}
        renderTile={(shape) => <CalendarCheckmarkTile shape={shape} />}
        extraSection={uploads.extraSection}
        patternLayout
        recentEmptyText='No recently used checkmarks'
        footer={uploads.uploadButton}
      />
      {uploads.modal}
    </div>
  );
}

export function CalendarCheckmarkSection({
  checkmark,
  onChange,
  picker,
}: {
  checkmark: CalendarGridConfig['checkmark'];
  onChange: GridPatch;
  picker: TilePickerGroupProps;
}): React.ReactElement {
  const expanded = checkmark !== null;
  const toggle = () => onChange({ checkmark: expanded ? null : { ...DEFAULT_CALENDAR_CHECKMARK } });

  return (
    <PanelSection
      title='Checkmark'
      expanded={expanded}
      onCollapsedClick={toggle}
      action={
        <SectionToggleButton
          expanded={expanded}
          label={expanded ? 'Remove checkmark' : 'Add checkmark'}
          onClick={toggle}
        />
      }
    >
      {checkmark ? (
        <CalendarCheckmarkFields
          checkmark={checkmark}
          onChange={(next) => onChange({ checkmark: next })}
          picker={picker}
        />
      ) : null}
    </PanelSection>
  );
}

export function CalendarWeekendSection({
  weekend,
  onChange,
}: {
  weekend: CalendarGridConfig['weekend'];
  onChange: GridPatch;
}): React.ReactElement {
  const expanded = weekend !== null;
  const toggle = () =>
    onChange({
      weekend: expanded
        ? null
        : { ...DEFAULT_CALENDAR_WEEKEND, days: [...DEFAULT_CALENDAR_WEEKEND.days] },
    });

  return (
    <PanelSection
      title='Highlight weekend'
      expanded={expanded}
      onCollapsedClick={toggle}
      action={
        <SectionToggleButton
          expanded={expanded}
          label={expanded ? 'Remove weekend highlight' : 'Add weekend highlight'}
          onClick={toggle}
        />
      }
    >
      {weekend ? (
        <div className='flex flex-col gap-2' onPointerDown={stopCanvasPointerDown}>
          <Select
            aria-label='Highlighted days'
            selectionMode='multiple'
            value={weekend.days.map(String)}
            onChange={(keys) =>
              onChange({
                weekend: { ...weekend, days: keys.map((key) => Number(key) as CalWeekday) },
              })
            }
            placeholder='Select days'
            renderValue={() => weekdaysLabel(weekend.days)}
            className='w-full!'
            triggerClassName={SELECT_TRIGGER}
            valueClassName={SELECT_VALUE}
          >
            {CAL_WEEKDAY_OPTIONS.map((option) => (
              <CalendarCheckboxItem
                key={option.value}
                id={String(option.value)}
                label={option.label}
              />
            ))}
          </Select>
          <SolidColorPickerField
            color={weekend.color}
            opacity={OPAQUE}
            solidRow
            onChange={({ color }) => color && onChange({ weekend: { ...weekend, color } })}
          />
        </div>
      ) : null}
    </PanelSection>
  );
}
