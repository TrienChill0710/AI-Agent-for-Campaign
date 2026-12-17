import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createCalendarLayerInBox } from '../data/defaults';
import { CalComponent } from '../data/engine/calendar.enum';
import { CALENDAR_TEMPLATES, DEFAULT_CALENDAR_TEMPLATE } from '../data/templates';
import CalendarInsertPanel from '../ui/CalendarInsertPanel';

describe('CalendarInsertPanel', () => {
  it('adds the default calendar from the CTA, each component and each template from its tile', () => {
    const onAdd = vi.fn();
    render(<CalendarInsertPanel onAdd={onAdd} onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add a Calendar' }));
    expect(onAdd).toHaveBeenLastCalledWith(DEFAULT_CALENDAR_TEMPLATE.id);
    for (const [name, component] of [
      ['Weekday', CalComponent.WEEKDAY],
      ['Day', CalComponent.DAY],
      ['Month', CalComponent.MONTH],
      ['Year', CalComponent.YEAR],
      ['Date grid', CalComponent.GRID],
    ] as const) {
      fireEvent.click(screen.getByRole('button', { name }));
      expect(onAdd).toHaveBeenLastCalledWith(component);
    }
    for (const template of CALENDAR_TEMPLATES) {
      fireEvent.click(screen.getByRole('button', { name: template.name }));
      expect(onAdd).toHaveBeenLastCalledWith(template.id);
    }
  });
});

describe('createCalendarLayerInBox', () => {
  it('fits the component aspect inside the insert box, centred, named after the component', () => {
    const layer = createCalendarLayerInBox(
      { x: 0, y: 0, width: 300, height: 300 },
      CalComponent.WEEKDAY,
    );
    expect(layer).toMatchObject({
      name: 'Weekday',
      xCoordinate: 0,
      yCoordinate: 100,
      width: 300,
      height: 100,
    });
    expect(layer.calendar.component).toBe(CalComponent.WEEKDAY);
    expect(
      createCalendarLayerInBox({ x: 0, y: 0, width: 300, height: 300 }, CalComponent.GRID).calendar
        .grid,
    ).not.toBeNull();
  });
});
