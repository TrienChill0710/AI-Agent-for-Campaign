import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkLayerPlugin, checkPluginImports } from '@makeit-pod/core/artwork/plugin/testkit';
import { createDefaultCalendarLayer } from '../data/defaults';
import { calendarLayerDefinition } from '../data/definition';
import {
  CalComponent,
  CalMonthStyle,
  CalWeekStart,
  CalWeekday,
} from '../data/engine/calendar.enum';
import { services } from './fixtures';

const DATA_DIR = path.resolve(import.meta.dirname, '../data');

function readSources(dir: string, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory())
      Object.assign(out, readSources(path.join(dir, entry.name), `${prefix}${entry.name}/`));
    else if (entry.name.endsWith('.ts')) {
      out[prefix + entry.name] = fs.readFileSync(path.join(dir, entry.name), 'utf8');
    }
  }
  return out;
}

describe('the calendar layer plugin', () => {
  it('holds the core plugin contract for every component', async () => {
    const layers = Object.values(CalComponent).map((component) =>
      createDefaultCalendarLayer({ x: 10, y: 20, zCoordinate: 1, component }),
    );
    const month = layers[2];
    const grid = layers[4];
    const edited = [
      {
        ...month,
        name: 'Edited',
        rotation: 30,
        opacity: 60,
        transform: { flipX: true, flipY: false },
        calendar: {
          ...month.calendar,
          date: '2024-02-29',
          style: CalMonthStyle.ROMAN,
          text: { ...month.calendar.text, fontSize: 48, color: '#FF0000' },
        },
      },
      {
        ...grid,
        calendar: {
          ...grid.calendar,
          grid: {
            weekStart: CalWeekStart.SUNDAY,
            weekText: { ...grid.calendar.text, color: '#00FF00' },
            checkmark: null,
            weekend: { days: [CalWeekday.SUNDAY], color: '#EB2F96' },
          },
        },
      },
    ];

    const issues = await checkLayerPlugin(calendarLayerDefinition, {
      layers: [...layers, ...edited],
      services,
    });
    // TODO(core): be-editor reads DATE_PICKER once core lists it; until then it is the only issue.
    expect(issues.filter((issue) => !issue.includes('"DATE_PICKER"'))).toEqual([]);
  });

  it('imports core only through the plugin API', () => {
    expect(checkPluginImports(readSources(DATA_DIR))).toEqual([]);
  });
});
