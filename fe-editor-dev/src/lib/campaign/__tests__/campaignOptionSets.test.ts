import type { OptionCondition } from '@makeit-pod/core/personalization/conditions/types';
import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import type {
  CampaignOption,
  OptionSettings,
  OptionType,
  OptionValue,
} from '@makeit-pod/core/personalization/options/types';
import { describe, expect, it } from 'vitest';
import type {
  CampaignDetailDto,
  CampaignOptionEntityRefDto,
  DefaultOptionSetResponseDto,
  UpdateCampaignDto,
} from '@/lib/api/types.gen';
import {
  buildCampaignStep3Request,
  datePickerDefaultOf,
  hydrateCampaignOptions,
  isDatePickerOption,
  mergeOptionServerIds,
  NO_OPTION_SERVER_IDS,
  optionFromDefaultDraft,
  withOptionServerIds,
} from '../campaignOptionSets';

const STAMP = '2026-11-06T00:00:00.000Z';

const value = (id: string, label: string, hidden = false): OptionValue => ({
  id,
  label,
  hidden,
  thumbnailMediaId: null,
});

const condition = (patch: Partial<OptionCondition>): OptionCondition => ({
  id: 'condition',
  optionId: null,
  operator: null,
  value: '',
  valueIds: [],
  ...patch,
});

const option = (
  id: string,
  type: OptionType,
  label: string,
  settings: Partial<OptionSettings> = {},
  extra: Partial<CampaignOption> = {},
): CampaignOption => ({
  id,
  type,
  label,
  origin: 'custom',
  templateId: null,
  settings: { ...createOptionSettings(type), initialImageKey: null, values: [], ...settings },
  ...extra,
});

/**
 * What the server answers after saving `body`: entities sent with a `clientRef` get an id (the
 * same id wherever that ref appears), the others keep theirs.
 */
function respond(body: UpdateCampaignDto): Pick<CampaignDetailDto, 'optionSets' | 'optionRules'> {
  const created = new Map<string, number>();
  const idOf = (ref: CampaignOptionEntityRefDto | undefined): number | null => {
    if (!ref) return null;
    if (ref.id != null) return ref.id;
    const key = ref.clientRef ?? '';
    if (!created.has(key)) created.set(key, 900 + created.size);
    return created.get(key) ?? null;
  };
  return {
    optionSets: (body.optionSets ?? []).map((set, position) => {
      const setId = idOf(set) ?? 0;
      return {
        id: setId,
        campaignId: 5,
        layoutId: set.layoutId ?? null,
        name: set.name,
        type: set.type,
        origin: set.origin ?? 'CUSTOM',
        position: set.position ?? position,
        settings: set.settings ?? null,
        sourceBinding: null,
        optionItems: (set.optionItems ?? []).map((item, index) => ({
          id: idOf(item) ?? 0,
          optionSetId: setId,
          name: item.name,
          value: item.value,
          position: item.position ?? index,
          isVisible: item.isVisible ?? true,
          thumbnailMediaId: item.thumbnailMediaId,
          createdAt: STAMP,
          updatedAt: STAMP,
        })),
        createdAt: STAMP,
        updatedAt: STAMP,
      };
    }),
    optionRules: (body.optionRules ?? []).map((rule, index) => ({
      id: index + 1,
      campaignId: 5,
      sourceOptionItemId: idOf(rule.sourceOptionItemRef),
      sourceOptionSetId: idOf(rule.sourceOptionSetRef),
      targetOptionSetId: idOf(rule.targetOptionSetRef) ?? 0,
      operator: rule.operator ?? 'ITEM_EQUALS',
      comparisonValue: rule.comparisonValue,
      logicOperator: rule.logicOperator ?? null,
      action: rule.action,
      priority: rule.priority ?? index,
      createdAt: STAMP,
      updatedAt: STAMP,
    })),
  };
}

/** Condition ids are made on load; everything else must come back as it was. */
const withAnyConditionIds = (options: CampaignOption[]) =>
  options.map((item) =>
    item.conditions
      ? {
          ...item,
          conditions: item.conditions.map((entry) => ({ ...entry, id: expect.any(String) })),
        }
      : item,
  );

const size = option('set-5', 'dropdown', 'Size', {
  values: [value('item-51', 'S'), value('item-52', 'M', true)],
  defaultValueId: 'item-52',
});
const name = option(
  'set-6',
  'text_input',
  'Name',
  { placeholder: 'Your name', maxLength: '12' },
  {
    conditions: [condition({ optionId: 'set-5', operator: 'is_any_of', valueIds: ['item-51'] })],
    conditionLogic: 'and',
  },
);
const note = option(
  'set-7',
  'text_area',
  'Note',
  {},
  {
    conditions: [condition({ optionId: 'set-6', operator: 'has_at_least', value: '3' })],
    conditionLogic: 'or',
  },
);

describe('buildCampaignStep3Request', () => {
  it('refers to saved options and values by their server ids', () => {
    const body = buildCampaignStep3Request([size, name]);

    expect(body.optionSets?.[0]).toMatchObject({
      id: 5,
      name: 'Size',
      type: 'DROPDOWN',
      origin: 'CUSTOM',
      position: 0,
      optionItems: [
        { id: 51, name: 'S', value: 'S', position: 0, isVisible: true },
        { id: 52, name: 'M', value: 'M', position: 1, isVisible: false },
      ],
    });
    expect(body.optionSets?.[0]?.settings).toMatchObject({ defaultValueIndex: 1 });
    expect(body.optionRules).toEqual([
      {
        targetOptionSetRef: { id: 6 },
        sourceOptionItemRef: { id: 51 },
        operator: 'ITEM_EQUALS',
        comparisonValue: null,
        logicOperator: 'AND',
        action: 'SHOW_OPTION',
        priority: 0,
      },
    ]);
  });

  it('refers to new options and values by a client ref', () => {
    const color = option('local-1', 'dropdown', 'Color', { values: [value('local-v', 'Red')] });

    const body = buildCampaignStep3Request([color]);

    expect(body.optionSets?.[0]).toMatchObject({
      clientRef: 'local-1',
      optionItems: [{ clientRef: 'local-v' }],
    });
    expect(body.optionSets?.[0]).not.toHaveProperty('id');
  });

  it('leaves out conditions the user did not finish', () => {
    const draft = option(
      'set-8',
      'text_input',
      'Draft',
      {},
      {
        conditions: [
          condition({ optionId: 'set-5', operator: null }),
          condition({ optionId: 'set-5', operator: 'is_any_of', valueIds: [] }),
          condition({ optionId: 'set-6', operator: 'has_exactly', value: '  ' }),
        ],
      },
    );

    expect(buildCampaignStep3Request([size, name, draft]).optionRules).toHaveLength(1);
  });

  it('sends the applied scenario only when there is one', () => {
    const scenarioApply = { scenarioId: 'senario_1', sourceFingerprint: 'abc' } as const;
    expect(buildCampaignStep3Request([], scenarioApply)).toMatchObject({ scenarioApply });
    expect(buildCampaignStep3Request([])).not.toHaveProperty('scenarioApply');
  });
});

describe('hydrateCampaignOptions', () => {
  it('loads back the saved options, values, default value and conditions', () => {
    const options = [size, name, note];

    const loaded = hydrateCampaignOptions(respond(buildCampaignStep3Request(options)));

    expect(loaded).toEqual(withAnyConditionIds(options));
  });

  it('points conditions of new options at the ids the server gave', () => {
    const color = option('local-1', 'dropdown', 'Color', { values: [value('local-v', 'Red')] });
    const engraving = option(
      'local-2',
      'text_input',
      'Engraving',
      {},
      {
        conditions: [
          condition({ optionId: 'local-1', operator: 'is_none_of', valueIds: ['local-v'] }),
        ],
      },
    );

    const [loadedColor, loadedEngraving] = hydrateCampaignOptions(
      respond(buildCampaignStep3Request([color, engraving])),
    );

    expect(loadedColor?.id).toMatch(/^set-\d+$/);
    expect(loadedEngraving?.conditions).toEqual([
      expect.objectContaining({
        optionId: loadedColor?.id,
        operator: 'is_none_of',
        valueIds: [loadedColor?.settings.values[0]?.id],
      }),
    ]);
  });

  it('loads nothing when the campaign has no option sets', () => {
    expect(hydrateCampaignOptions({})).toEqual([]);
  });
});

describe('withOptionServerIds', () => {
  const ids = mergeOptionServerIds(NO_OPTION_SERVER_IDS, {
    optionSets: [{ clientRef: 'local-1', id: 900 }],
    optionItems: [{ clientRef: 'local-v', id: 901 }],
  });
  const color = option('local-1', 'dropdown', 'Color', {
    values: [value('local-v', 'Red'), value('local-w', 'Blue')],
    defaultValueId: 'local-v',
  });
  const engraving = option(
    'local-2',
    'text_input',
    'Engraving',
    {},
    {
      conditions: [
        condition({ optionId: 'local-1', operator: 'is_any_of', valueIds: ['local-v'] }),
      ],
    },
  );

  it('gives saved options, values and their references the ids the server gave', () => {
    const [nextColor, nextEngraving] = withOptionServerIds([color, engraving], ids);

    expect(nextColor?.id).toBe('set-900');
    expect(nextColor?.settings.values.map((entry) => entry.id)).toEqual(['item-901', 'local-w']);
    expect(nextColor?.settings.defaultValueId).toBe('item-901');
    expect(nextEngraving?.id).toBe('local-2'); // not saved yet
    expect(nextEngraving?.conditions?.[0]).toMatchObject({
      optionId: 'set-900',
      valueIds: ['item-901'],
    });
  });

  it('returns the same options when none was saved with a client ref', () => {
    const options = [size, name];

    expect(withOptionServerIds(options, ids)).toBe(options);
    expect(withOptionServerIds(options, NO_OPTION_SERVER_IDS)).toBe(options);
  });

  it('keeps the ids from earlier saves when a later save maps nothing', () => {
    const merged = mergeOptionServerIds(ids, undefined);

    expect(withOptionServerIds([color], merged)[0]?.id).toBe('set-900');
  });
});

describe('calendar date picker options', () => {
  const draft = {
    pageId: 1,
    capability: 'CALENDAR_DATE',
    layoutId: 11,
    sourceLayerId: 101,
    sourceSharedLayerId: null,
    name: 'Calendar month',
    type: 'DATE_PICKER',
    origin: 'PERSONALIZE',
    position: 0,
    settings: { defaultValue: '2027-02-14' },
    clientRef: 'artwork-10-page-1-layer-101-CALENDAR_DATE',
    sourceBinding: {
      kind: 'ARTWORK_LAYER',
      artworkId: 10,
      pageId: 1,
      facet: 'BASELINE',
      capability: 'CALENDAR_DATE',
      target: { kind: 'LAYER', layerId: 101 },
    },
    optionItems: [],
  } as unknown as DefaultOptionSetResponseDto;

  it('reads the default date and saves the option back as DATE_PICKER', () => {
    const option = optionFromDefaultDraft(draft);
    expect(isDatePickerOption(option)).toBe(true);
    expect(datePickerDefaultOf(option)).toBe('2027-02-14');

    const [set] =
      buildCampaignStep3Request([{ ...option, label: 'Pick your date' }]).optionSets ?? [];
    expect(set).toMatchObject({
      clientRef: 'artwork-10-page-1-layer-101-CALENDAR_DATE',
      capability: 'CALENDAR_DATE',
      name: 'Pick your date',
      type: 'DATE_PICKER',
      origin: 'PERSONALIZE',
      settings: expect.objectContaining({ defaultValue: '2027-02-14' }),
      sourceBinding: expect.objectContaining({ capability: 'CALENDAR_DATE' }),
    });
  });

  it('is no date picker for other types', () => {
    const option = optionFromDefaultDraft({ ...draft, type: 'TEXT_INPUT' });
    expect(isDatePickerOption(option)).toBe(false);
  });
});

describe('moonphase style options', () => {
  const draft = {
    pageId: 1,
    capability: 'MOON_PHASE_STYLE',
    layoutId: 11,
    sourceLayerId: 101,
    name: 'Moon style',
    type: 'IMAGE_SWATCH',
    origin: 'PERSONALIZE',
    position: 0,
    settings: { defaultValue: 'light-moon' },
    clientRef: 'artwork-10-page-1-layer-101-MOON_PHASE_STYLE',
    optionItems: [
      { name: 'Light Moon', value: 'light-moon', position: 0, isVisible: true, media: null },
      {
        name: 'Our moon',
        value: 'custom-1',
        position: 1,
        isVisible: true,
        thumbnailMedia: { mimeType: 'image/png', fileUrl: 'https://cdn.test/full.png' },
      },
    ],
  } as unknown as DefaultOptionSetResponseDto;

  it('draws a built-in style swatch from its value and keeps the custom picture', () => {
    const option = optionFromDefaultDraft(draft);
    const values = (option.settings as { values: OptionValue[] }).values;
    expect(values.map((item) => item.thumbnail)).toEqual([
      '/images/moonphase/styles/light-moon/5.webp',
      'https://cdn.test/full.png',
    ]);
  });
});
