import type { AgentForm } from './forms';

/**
 * The agent protocol. Whatever runs inside the agent, it only sends these
 * events; the orchestrator turns them into flow A or B, in order.
 */

export interface AgentButton {
  label: string;
  role: 'primary' | 'secondary' | 'ghost';
  /** Action id, e.g. "apply", "undo", "retry". */
  action: string;
}

export interface AgentQuestionStep {
  question: string;
  control: 'radio' | 'checkbox';
  options: string[];
}

export type AgentAnswerBlock =
  | { type: 'text'; text: string }
  | { type: 'textLayer'; parts: (string | { layer: string; id: string })[] }
  | { type: 'actions'; buttons: AgentButton[] }
  | { type: 'plan'; intro: string; items: string[]; buttons: AgentButton[] }
  | ({ type: 'question' } & AgentQuestionStep & {
        /** Later steps of a multi-step question (shown as 1/2, 2/2 in one card). */
        more?: AgentQuestionStep[];
      })
  | {
      type: 'callout';
      tone: 'confirm' | 'warning' | 'error';
      title: string;
      body: string;
      buttons: AgentButton[];
    }
  /**
   * After the work is done: one sentence, 2–3 next-step suggestions, and a
   * recovery button only when something needs fixing. No Undo.
   */
  | { type: 'completion'; text: string; suggestions?: AgentButton[]; recovery?: AgentButton }
  /** A Question card with an Options slot (sources, text blocks, names…). */
  | { type: 'form'; question: string; form: AgentForm }
  | { type: 'custom'; id: string };

export type AgentEvent =
  /** At most one sentence, once. */
  | { type: 'lead'; text: string }
  /** A work step: the status shows; title and detail go to the trace. */
  | { type: 'step'; status: string; title: string; detail?: string }
  /** Mid-way remark: trace only, never shown outside. */
  | { type: 'note'; text: string }
  /** Exactly once; ends the turn. */
  | { type: 'answer'; blocks: AgentAnswerBlock[] }
  /** System failure (connection lost, …). Not sent by the model itself. */
  | { type: 'error'; message: string };

const DECISIONS = new Set(['question', 'plan', 'callout', 'form', 'custom']);

function buttonsOf(block: AgentAnswerBlock): AgentButton[] {
  if (block.type === 'completion')
    return [...(block.suggestions ?? []), ...(block.recovery ? [block.recovery] : [])];
  return 'buttons' in block ? block.buttons : [];
}

/** Composition rules. Returns why an answer is rejected, or undefined if it is fine. */
export function validateAnswer(blocks: AgentAnswerBlock[]): string | undefined {
  if (blocks.length < 1 || blocks.length > 3) return 'An answer has 1–3 blocks.';
  const decisions = blocks.filter((block) => DECISIONS.has(block.type));
  if (decisions.length > 1) return 'Only one decision block per answer.';
  if (decisions.length === 1 && !DECISIONS.has(blocks.at(-1)?.type ?? ''))
    return 'A decision block must be the last block.';
  for (const [index, block] of blocks.entries()) {
    if (block.type === 'actions') {
      const before = blocks[index - 1]?.type;
      if (before !== 'text' && before !== 'textLayer')
        return 'Actions must follow text or text + layer.';
      if (block.buttons.length > 2) return 'At most 2 buttons.';
    }
  }
  for (const block of blocks) {
    if (block.type !== 'completion') continue;
    if ((block.suggestions?.length ?? 0) > 3) return 'At most 3 suggestions.';
    if (buttonsOf(block).some((button) => button.action === 'undo'))
      return 'No Undo in a completion: the editor has its own.';
  }
  const buttons = blocks.flatMap(buttonsOf);
  const actions = new Set(buttons.map((button) => button.action));
  if (actions.has('apply') && actions.has('undo')) return 'Apply or Undo, not both.';
  if (buttons.filter((button) => button.role === 'primary').length > 1)
    return 'At most one primary button.';
  return undefined;
}

/** Answers that wait for a decision show no Response actions. */
export function awaitsDecision(blocks: AgentAnswerBlock[]) {
  return blocks.some((block) => DECISIONS.has(block.type));
}
