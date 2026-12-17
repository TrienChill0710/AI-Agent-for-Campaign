import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { validateAnswer } from '../compose/agent';
import { createTurnOrchestrator, type TurnView } from '../compose/orchestrator';

describe('validateAnswer', () => {
  it('accepts text + actions', () => {
    expect(
      validateAnswer([
        { type: 'text', text: 'Hi' },
        { type: 'actions', buttons: [{ label: 'Apply', role: 'secondary', action: 'apply' }] },
      ]),
    ).toBeUndefined();
  });
  it('rejects a block after a callout, two primaries, apply + undo, orphan actions', () => {
    const callout = {
      type: 'callout' as const,
      tone: 'confirm' as const,
      title: 't',
      body: 'b',
      buttons: [],
    };
    expect(validateAnswer([callout, { type: 'text', text: 'x' }])).toMatch(/last block/);
    expect(
      validateAnswer([
        {
          ...callout,
          buttons: [
            { label: 'A', role: 'primary', action: 'a' },
            { label: 'B', role: 'primary', action: 'b' },
          ],
        },
      ]),
    ).toMatch(/primary/);
    expect(
      validateAnswer([
        { type: 'text', text: 'x' },
        {
          type: 'actions',
          buttons: [
            { label: 'Apply', role: 'secondary', action: 'apply' },
            { label: 'Undo', role: 'secondary', action: 'undo' },
          ],
        },
      ]),
    ).toMatch(/Apply or Undo/);
    expect(validateAnswer([{ type: 'actions', buttons: [] }])).toMatch(/follow text/);
  });
});

describe('createTurnOrchestrator', () => {
  let now = 0;
  beforeEach(() => {
    vi.useFakeTimers();
    now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  const advance = (ms: number) => {
    for (let i = 0; i < ms; i += 10) {
      now += 10;
      vi.advanceTimersByTime(10);
    }
  };

  it('paces a messy agent into flow B and drops the late lead', () => {
    const views: TurnView[] = [];
    const turn = createTurnOrchestrator((view) => views.push(view));
    turn.send({ type: 'step', status: 'One…', title: 'One' });
    turn.send({ type: 'note', text: 'n' });
    turn.send({ type: 'lead', text: 'late' });
    turn.send({ type: 'step', status: 'Two…', title: 'Two' });
    turn.send({ type: 'answer', blocks: [{ type: 'text', text: 'Done' }] });
    advance(500);
    expect(views.at(-1)?.phase).toBe('thinking'); // Thinking holds 600ms
    advance(200);
    expect(views.at(-1)).toMatchObject({ phase: 'lead', lead: 'Working on it.' });
    advance(800);
    expect(views.at(-1)).toMatchObject({ phase: 'reasoning', status: 'One…' });
    advance(700);
    expect(views.at(-1)).toMatchObject({ phase: 'reasoning', status: 'Two…' });
    advance(700);
    const last = views.at(-1);
    expect(last?.phase).toBe('done');
    expect(last?.lead).toBe('Working on it.');
    expect(last?.blocks.map((block) => block.type)).toEqual(['text', 'responseActions']);
    expect(last?.trace.map((step) => step.title)).toEqual(['Note', 'One', 'Two']);
  });

  it('flow A: answer replaces Thinking; decisions get no response actions', () => {
    const views: TurnView[] = [];
    const turn = createTurnOrchestrator((view) => views.push(view));
    turn.send({
      type: 'answer',
      blocks: [{ type: 'question', question: 'Q?', control: 'radio', options: ['a'] }],
    });
    advance(600);
    expect(views.at(-1)?.phase).toBe('done');
    expect(views.at(-1)?.lead).toBeUndefined();
    expect(views.at(-1)?.blocks.map((block) => block.type)).toEqual(['question']);
  });

  it('times out after 60s of silence and stops on demand', () => {
    const views: TurnView[] = [];
    createTurnOrchestrator((view) => views.push(view));
    vi.advanceTimersByTime(60_000);
    expect(views.at(-1)?.phase).toBe('error');

    const stopped: TurnView[] = [];
    const turn = createTurnOrchestrator((view) => stopped.push(view));
    turn.stop();
    expect(stopped.at(-1)).toMatchObject({ phase: 'stopped', interrupted: 'thinking' });
  });
});

describe('scripted scenarios', () => {
  it('only send answers that pass the composition rules', async () => {
    const { SCENARIOS } = await import('../compose/scenarios');
    for (const scenario of SCENARIOS) {
      if (scenario.id === 'invalid') continue;
      for (const { event } of scenario.events) {
        if (event.type === 'answer')
          expect([scenario.id, validateAnswer(event.blocks)]).toEqual([scenario.id, undefined]);
      }
      for (const target of Object.values(scenario.next ?? {}))
        expect(SCENARIOS.some((item) => item.id === target)).toBe(true);
    }
  });
});
