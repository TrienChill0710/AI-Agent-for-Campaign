import type { LayerTextPart } from '../parts/LayerText';
import type { ButtonRole, CalloutTone, QuestionSpec } from '../engine/types';
import type { AgentForm } from './forms';

/**
 * One answer block. A reply is a list of these: whoever answers (a script
 * today, the orchestrator agent later) only picks blocks and their order;
 * the chat draws each one with its own component.
 */
export type AnswerBlock = { id: string } & (
  | { type: 'text'; text: string }
  | { type: 'layerText'; parts: LayerTextPart[] }
  | { type: 'plan'; items: string[] }
  | { type: 'callout'; tone?: CalloutTone; title: string; body?: string }
  | { type: 'question'; spec: QuestionSpec }
  | { type: 'actions'; actions: { id: string; label: string; role: ButtonRole }[] }
  | {
      type: 'completion';
      text: string;
      recovery?: { id: string; label: string };
      suggestions: { id: string; label: string }[];
    }
  | { type: 'form'; question: string; form: AgentForm }
  /** `retry`: show Retry (runs the turn again). */
  | { type: 'responseActions'; copyText: string; retry?: boolean }
  /** A host-only block (e.g. an image grid); the host draws it by `id`. */
  | { type: 'custom' }
);

/** The Basic layer of a turn: Thinking → Reasoning (running) → Worked for (done). */
export interface TurnProcess {
  /** Step label while working, e.g. "Reading the canvas…". Omit for plain "Thinking". */
  status?: string;
  working: boolean;
  workedMs?: number;
  trace?: { title: string; detail: string }[];
}
