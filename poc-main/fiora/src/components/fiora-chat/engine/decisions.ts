import type { Decision, DecisionKind, DecisionState, QuestionSpec, TurnResult } from './types';

/**
 * Decision lifecycle for the Fiora chat — one place for every rule, shared by
 * confirmations, warnings, clarifications and single / multi / visual choices.
 *
 *   pending ──► confirmed   the user pressed the confirm button or answered
 *           ├─► declined    the user pressed the decline button, skipped, or said no
 *           ├─► dismissed   the user moved on to something unrelated
 *           ├─► superseded  a newer request replaced it (only one is ever pending)
 *           └─► expired     the canvas changed, so the request no longer holds
 *
 * Every resolved state is final. A new prompt is never taken as confirmation.
 */

export const RESOLVED_STATES: DecisionState[] = [
  'confirmed',
  'declined',
  'dismissed',
  'superseded',
  'expired',
];

export function isPending(
  decision: Decision | undefined,
): decision is Decision & { state: 'pending' } {
  return decision?.state === 'pending';
}

/** Only pending moves, and only to a resolved state. */
export function canTransition(from: DecisionState, to: DecisionState): boolean {
  return from === 'pending' && RESOLVED_STATES.includes(to);
}

export function resolveDecision(decision: Decision, to: DecisionState, note?: string): Decision {
  if (!canTransition(decision.state, to)) return decision;
  return { ...decision, state: to, note };
}

function questionKind(question: QuestionSpec): DecisionKind {
  return question.steps.some((step) => step.mode === 'multi') ? 'multi' : 'single';
}

/** The decision a fresh result asks for, if any. */
export function decisionFromResult(
  result: TurnResult,
  canvasKey: string | undefined,
): Decision | undefined {
  if (result.question) {
    return { kind: questionKind(result.question), state: 'pending' };
  }
  const spec = result.decision;
  if (!spec) return undefined;
  return {
    kind: spec.kind,
    state: 'pending',
    confirmId: spec.confirmId,
    declineId: spec.declineId,
    canvasKey: spec.dependsOnCanvas ? canvasKey : undefined,
  };
}

// ── What a new prompt means for the pending request ─────────────────────
//
// Test mode has no model to read intent, so this is a plain keyword heuristic.

export type PromptIntent =
  /** Picks one of the offered options (questions only). */
  | 'answer'
  /** Says no / cancel / skip. */
  | 'decline'
  /** Says yes in words. Never acted on: the user has to press the button. */
  | 'affirm'
  /** Asks about the request; it stays pending. */
  | 'clarify'
  /** Changes what was asked; the request is replaced by a revised one. */
  | 'modify'
  /** Something unrelated; the request is dismissed. */
  | 'abandon';

const END = String.raw`(?=$|[\s,.!?])`;
const DECLINE = new RegExp(
  `^(no|nope|nah|cancel|stop|skip|don't|do not|never mind|không|thôi|hủy|huỷ|bỏ qua)${END}`,
  'i',
);
const AFFIRM = new RegExp(
  `^(yes|yeah|yep|ok|okay|sure|go ahead|do it|confirm|start|delete|flatten|proceed|có|ừ|ok luôn|làm đi|đồng ý)${END}`,
  'i',
);
const MODIFY = new RegExp(
  `^(instead|actually|but|make it|change|only|just|rather|use|switch|thay|đổi|chỉ|nhưng)${END}`,
  'i',
);
const CLARIFY = new RegExp(
  `^(why|what|how|which|will|would|can|could|does|do|is|are|tại sao|sao|là gì|có thể|như thế nào)${END}`,
  'i',
);

/** Options the text names, for a question request. */
export function matchOptions(text: string, question: QuestionSpec | undefined): string[] {
  if (!question) return [];
  const lower = text.toLowerCase();
  return question.steps
    .flatMap((step) => step.options)
    .filter((option) => lower.includes(option.toLowerCase()));
}

export function classifyPrompt(text: string, question?: QuestionSpec): PromptIntent {
  const trimmed = text.trim();
  if (trimmed.startsWith('/')) return 'abandon';
  if (DECLINE.test(trimmed)) return 'decline';
  if (question && matchOptions(trimmed, question).length > 0) return 'answer';
  if (AFFIRM.test(trimmed)) return 'affirm';
  if (trimmed.endsWith('?') || CLARIFY.test(trimmed)) return 'clarify';
  if (MODIFY.test(trimmed)) return 'modify';
  return 'abandon';
}
