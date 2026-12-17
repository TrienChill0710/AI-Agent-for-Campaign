import { describe, expect, it } from 'vitest';
import {
  canTransition,
  classifyPrompt,
  decisionFromResult,
  matchOptions,
  resolveDecision,
} from '../engine/decisions';
import type { Decision, QuestionSpec } from '../engine/types';

const pending: Decision = {
  kind: 'confirmation',
  state: 'pending',
  confirmId: 'start',
  declineId: 'cancel',
};
const question: QuestionSpec = {
  steps: [
    {
      id: 'format',
      question: 'Which format?',
      mode: 'single',
      options: ['Post 4:5', 'Story 9:16'],
    },
  ],
};

describe('decision lifecycle', () => {
  it('only moves from pending, and only to a resolved state', () => {
    expect(canTransition('pending', 'confirmed')).toBe(true);
    expect(canTransition('pending', 'pending')).toBe(false);
    expect(canTransition('declined', 'confirmed')).toBe(false);
    const declined = resolveDecision(pending, 'declined', 'Cancel');
    expect(resolveDecision(declined, 'confirmed')).toBe(declined);
  });

  it('opens a request for questions and marked actions, with a canvas snapshot when needed', () => {
    expect(decisionFromResult({ question }, 'k')?.kind).toBe('single');
    expect(decisionFromResult({ text: 'hi' }, 'k')).toBeUndefined();
    const spec = { kind: 'confirmation' as const, confirmId: 'delete', declineId: 'cancel' };
    expect(decisionFromResult({ decision: spec }, 'k')?.canvasKey).toBeUndefined();
    expect(
      decisionFromResult({ decision: { ...spec, dependsOnCanvas: true } }, 'k')?.canvasKey,
    ).toBe('k');
  });
});

describe('classifyPrompt', () => {
  it('never reads a typed yes as confirmation', () => {
    expect(classifyPrompt('yes, delete them')).toBe('affirm');
    expect(classifyPrompt('ok')).toBe('affirm');
  });

  it('reads no, questions, changes and new commands', () => {
    expect(classifyPrompt('no thanks')).toBe('decline');
    expect(classifyPrompt('thôi')).toBe('decline');
    expect(classifyPrompt('why 4 formats?')).toBe('clarify');
    expect(classifyPrompt('instead only do Story')).toBe('modify');
    expect(classifyPrompt('/test quick')).toBe('abandon');
    expect(classifyPrompt('make it 3 formats')).toBe('modify');
    expect(classifyPrompt('add a drop shadow to the logo')).toBe('abandon');
  });

  it('treats naming an offered option as an answer', () => {
    expect(classifyPrompt('story 9:16 please', question)).toBe('answer');
    expect(matchOptions('story 9:16 please', question)).toEqual(['Story 9:16']);
  });
});
