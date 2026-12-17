import { describe, expect, it } from 'vitest';
import { SEND_ANCHOR_RATIO, sendScrollTarget } from '../chat/sendScroll';
import { layerChipLabel, takeWithinLimit, validateImage } from '../engine/attachments';
import { resultBlocks } from '../engine/blocks';
import { formatAnswers, formatWorkedFor } from '../engine/format';
import { plainText, tokenizeRichText } from '../engine/richText';
import { resolveCommand, SCENARIOS, TEST_COMMANDS } from '../engine/scenarios';

describe('resolveCommand', () => {
  it('maps every listed /test command to its scenario', () => {
    for (const command of TEST_COMMANDS) {
      expect(resolveCommand(`/test ${command.name}`)).toBe(command.scenarioId);
      expect(SCENARIOS[command.scenarioId]).toBeDefined();
    }
  });

  it('shows the command list for /test alone or an unknown name', () => {
    expect(resolveCommand('/test')).toBe('help');
    expect(resolveCommand('  /TEST  ')).toBe('help');
    expect(resolveCommand('/test nope')).toBe('help');
  });

  it('treats anything else as plain chat', () => {
    expect(resolveCommand('make it bolder')).toBe('unknown');
  });
});

describe('scenario rules', () => {
  const results = Object.values(SCENARIOS).flatMap((scenario) => [
    { scenario, result: scenario.result({ attempt: 1 }) },
    { scenario, result: scenario.result({ attempt: 2 }) },
  ]);

  it('never offers Apply and Undo in the same reply', () => {
    for (const { result } of results) {
      const labels = (result.actions ?? []).map((action) => action.label);
      expect(labels.includes('Apply') && labels.includes('Undo')).toBe(false);
    }
  });

  it('gives a lead answer only to scenarios that reason (1B)', () => {
    for (const scenario of Object.values(SCENARIOS)) {
      expect(Boolean(scenario.lead)).toBe(Boolean(scenario.steps?.length));
    }
  });

  it('changes the reasoning status at least twice for /test reason', () => {
    expect(SCENARIOS.reason.steps?.length).toBeGreaterThanOrEqual(3);
  });

  it('answers /test quick without reasoning', () => {
    expect(SCENARIOS.quick.steps).toBeUndefined();
    expect(SCENARIOS.quick.lead).toBeUndefined();
  });

  it('only follows up to scenarios that exist', () => {
    for (const scenario of Object.values(SCENARIOS)) {
      for (const next of Object.values(scenario.followUps ?? {})) {
        expect(SCENARIOS[next]).toBeDefined();
      }
    }
  });

  it('fails /test error first, then succeeds on Retry', () => {
    expect(SCENARIOS.error.result({ attempt: 1 }).callout?.tone).toBe('error');
    expect(SCENARIOS.error.result({ attempt: 2 }).callout).toBeUndefined();
  });
});

describe('formatWorkedFor', () => {
  it('keeps one decimal under 10s and whole seconds after', () => {
    expect(formatWorkedFor(2400)).toBe('2.4s');
    expect(formatWorkedFor(6000)).toBe('6s');
    expect(formatWorkedFor(12_600)).toBe('13s');
    expect(formatWorkedFor(10)).toBe('0.1s');
  });
});

describe('formatAnswers', () => {
  it('joins choices and typed text, one group per step', () => {
    expect(
      formatAnswers([
        { selected: ['Story 9:16'], custom: '' },
        { selected: ['Logo', 'Headline'], custom: ' QR code ' },
      ]),
    ).toBe('Story 9:16 · Logo, Headline, QR code');
  });
});

describe('rich text', () => {
  it('splits words and keeps bold spans', () => {
    const tokens = tokenizeRichText('Use **Fraunces Semibold** now');
    expect(tokens.map((token) => token.text).join('')).toBe('Use Fraunces Semibold now');
    expect(tokens.filter((token) => token.bold).map((token) => token.text.trim())).toEqual([
      'Fraunces',
      'Semibold',
    ]);
    expect(plainText('a **b**')).toBe('a b');
  });
});

describe('resultBlocks', () => {
  it('orders blocks text → card → buttons → response actions', () => {
    expect(
      resultBlocks({
        text: 'x',
        responseActions: true,
        actions: [{ id: 'a', label: 'A', role: 'secondary' }],
        callout: { tone: 'default', title: 't', body: 'b' },
      }),
    ).toEqual(['callout', 'actions', 'responseActions']);
  });
});

describe('attachments', () => {
  it('labels one chip for the canvas selection', () => {
    expect(layerChipLabel([])).toBeNull();
    expect(layerChipLabel([{ id: '1', name: 'Hero frame' }])).toBe('Hero frame');
    expect(
      layerChipLabel([
        { id: '1', name: 'a' },
        { id: '2', name: 'b' },
      ]),
    ).toBe('2 layers selected');
  });

  it('caps images at 10', () => {
    expect(takeWithinLimit([1, 2, 3], 8)).toEqual({ accepted: [1, 2], overflow: 1 });
    expect(takeWithinLimit([1], 10)).toEqual({ accepted: [], overflow: 1 });
  });

  it('accepts PNG / JPG / WEBP up to 10 MB', () => {
    const file = (type: string, size = 10) => new File([new Uint8Array(size)], 'x', { type });
    expect(validateImage(file('image/png'))).toBeNull();
    expect(validateImage(file('image/gif'))).toMatch(/Unsupported/);
    expect(validateImage(file('image/jpeg', 11 * 1024 * 1024))).toMatch(/too large/);
  });
});

describe('send scroll', () => {
  it('glides a message that lands too low to ~42% of the viewport', () => {
    const box = { anchorTop: 500, anchorHeight: 40, scrollTop: 0, viewportHeight: 600 };
    expect(sendScrollTarget(box)).toBeCloseTo(500 - 600 * SEND_ANCHOR_RATIO);
  });

  it('stays put while there is room under the message for the reply', () => {
    // lands at 300 of 600: 260px free below (> 15%), so no scroll
    const box = { anchorTop: 300, anchorHeight: 40, scrollTop: 0, viewportHeight: 600 };
    expect(sendScrollTarget(box)).toBeNull();
  });

  it('does not scroll when the message is already above the line', () => {
    const box = { anchorTop: 200, anchorHeight: 40, scrollTop: 0, viewportHeight: 600 };
    expect(sendScrollTarget(box)).toBeNull();
  });
});
