'use client';

import type React from 'react';
import ArtworkTransformSection from '@/components/artwork/editor/panels/shared/MultiTransformSection';
import { SectionDivider } from '@/components/artwork/editor/panels/shared';
import PersonalizeToggleTab from '@/components/artwork/editor/panels/shared/personalize/PersonalizeToggleTab';
import PropertyPanelShell from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import { CALENDAR_COMPONENT_LABELS } from '../../data/defaults';
import { CalComponent } from '../../data/engine/calendar.enum';
import { useCalendarLayerActions, useCalendarUnit } from '../useCalendarLayerActions';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import CalendarDateField from './CalendarDateField';
import CalendarDesignTab from './CalendarDesignTab';
import CalendarPersonalizeTab, { CALENDAR_PERSONALIZE_COPY } from './CalendarPersonalizeTab';

export default function CalendarPropertyPanel(): React.ReactElement {
  const { isMulti, commonKind } = useArtworkPropertySelection();
  const { layer } = useCalendarLayerActions();
  const unit = useCalendarUnit();
  const setPanelDismissed = useArtworkEditorStore((s) => s.setTextPanelDismissed);
  const close = () => setPanelDismissed(true);

  if (unit) {
    return (
      <PropertyPanelShell
        title='Calendar'
        ariaLabel='Calendar properties'
        designTab={
          <>
            <ArtworkTransformSection />
            <SectionDivider />
            <CalendarDateField
              key={unit.linkId}
              value={unit.date}
              onChange={(date) => unit.patch({ date })}
            />
          </>
        }
        onClose={close}
        personalizeTab={
          <PersonalizeToggleTab
            {...CALENDAR_PERSONALIZE_COPY}
            enabled={unit.personalizeEnabled}
            onChange={(enabled) => unit.patch({ personalize: { enabled } })}
          />
        }
      />
    );
  }

  const title = layer ? CALENDAR_COMPONENT_LABELS[layer.calendar.component] : 'Calendar';
  const isLine = !isMulti && layer?.calendar.component === CalComponent.LINE;
  return (
    <PropertyPanelShell
      title={isMulti ? 'Calendar' : title}
      ariaLabel='Calendar properties'
      isMulti={isMulti && commonKind === 'calendar'}
      hideTabs={isLine}
      designTab={<CalendarDesignTab />}
      multiDesignTab={<ArtworkTransformSection />}
      onClose={close}
      personalizeTab={isLine ? <CalendarDesignTab /> : <CalendarPersonalizeTab />}
    />
  );
}
