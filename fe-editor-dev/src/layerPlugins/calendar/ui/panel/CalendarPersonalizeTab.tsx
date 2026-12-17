'use client';

import type React from 'react';
import PersonalizeToggleTab from '@/components/artwork/editor/panels/shared/personalize/PersonalizeToggleTab';
import { useCalendarLayerActions } from '../useCalendarLayerActions';

export const CALENDAR_PERSONALIZE_COPY = {
  title: 'Date',
  description: 'Buyers can choose their own date to display on artwork',
  offText: "Buyers can't choose their own date",
  turnOnLabel: 'Personalize date',
} as const;

export default function CalendarPersonalizeTab(): React.ReactElement | null {
  const { layer, patch } = useCalendarLayerActions();
  if (!layer) return null;

  return (
    <PersonalizeToggleTab
      {...CALENDAR_PERSONALIZE_COPY}
      enabled={layer.calendar.personalize.enabled}
      onChange={(enabled) => patch({ personalize: { enabled } })}
    />
  );
}
