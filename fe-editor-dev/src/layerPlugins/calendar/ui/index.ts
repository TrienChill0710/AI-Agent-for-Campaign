'use client';

import CalendarIcon from '@/assets/icons/layer/calendar.svg';
import { CalendarDays } from 'lucide-react';
import type { ArtworkLayerUI } from '@/components/artwork/editor/layers/layerUI';
import { createCalendarLayerInBox } from '../data/defaults';
import { CalComponent } from '../data/engine/calendar.enum';
import { oneOf } from '@makeit-pod/core/artwork/engines/layerKit/parse-helpers';
import { DEFAULT_CALENDAR_TEMPLATE, findCalendarTemplate } from '../data/templates';
import { buildCalendarTemplate } from './buildCalendarTemplate';
import ArtworkCalendarCanvasItem from './ArtworkCalendarCanvasItem';
import CalendarInsertPanel from './CalendarInsertPanel';
import CalendarLayerToolbar from './CalendarLayerToolbar';
import CalendarPropertyPanel from './panel';
import CalendarBuyerPreviewPanel from './panel/CalendarBuyerPreviewPanel';

export const calendarLayerUI = {
  kind: 'calendar',
  label: 'Calendar',
  icon: CalendarDays,
  listIcon: { Icon: CalendarIcon, box: 12 },
  CanvasItem: ArtworkCalendarCanvasItem,
  PropertyPanel: CalendarPropertyPanel,
  Toolbar: CalendarLayerToolbar,
  personalize: { BuyerPreview: CalendarBuyerPreviewPanel },
  insert: {
    group: 'element',
    order: 50,
    card: {
      bgColor: '#f4f4f5',
      iconBgColor: '#daf6eb',
      textColor: '#52525b',
      illustration: '/images/artwork/element-menu/calendar.svg',
    },
    panel: CalendarInsertPanel,
    create: (_board, placement, template) =>
      createCalendarLayerInBox(
        placement,
        oneOf(template, Object.values(CalComponent), CalComponent.GRID),
      ),
    createGroup: (placement, template) =>
      Object.values<string>(CalComponent).includes(template ?? '')
        ? null
        : buildCalendarTemplate(
            findCalendarTemplate(template) ?? DEFAULT_CALENDAR_TEMPLATE,
            placement,
          ),
  },
} satisfies ArtworkLayerUI<'calendar'>;
