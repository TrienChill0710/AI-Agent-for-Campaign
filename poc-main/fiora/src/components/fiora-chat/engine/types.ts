export type ButtonRole = 'primary' | 'secondary' | 'ghost';

export interface TurnAction {
  id: string;
  label: string;
  role: ButtonRole;
}

/** What a decision request asks the user for. Questions derive single / multi. */
export type DecisionKind =
  | 'confirmation'
  | 'warning'
  | 'clarification'
  | 'single'
  | 'multi'
  | 'visual';

export type DecisionState =
  | 'pending'
  | 'confirmed'
  | 'declined'
  | 'dismissed'
  | 'superseded'
  | 'expired';

/** Marks a result's actions as a decision request (see engine/decisions.ts). */
export interface DecisionSpec {
  kind: DecisionKind;
  /** Action that confirms; the other one declines. */
  confirmId: string;
  declineId: string;
  /** Revalidate against the canvas before running the confirm action. */
  dependsOnCanvas?: boolean;
}

/** A decision request's live state, owned by the chat engine. */
export interface Decision {
  kind: DecisionKind;
  state: DecisionState;
  confirmId?: string;
  declineId?: string;
  /** Canvas snapshot when asked, for canvas-dependent requests. */
  canvasKey?: string;
  /** Shown with the resolved status, e.g. the button that was pressed. */
  note?: string;
}

export interface TraceStep {
  title: string;
  detail: string;
}

export type CalloutTone = 'default' | 'warning' | 'error';

export interface CalloutSpec {
  tone: CalloutTone;
  title: string;
  body: string;
}

export interface QuestionStep {
  id: string;
  question: string;
  /** single = radio (pick one), multi = checkbox (pick many) */
  mode: 'single' | 'multi';
  options: string[];
}

export interface QuestionSpec {
  steps: QuestionStep[];
}

/** One answer per step: the chosen options plus the free text typed in "Something else…". */
export interface QuestionAnswer {
  stepId: string;
  selected: string[];
  custom: string;
}

/** Result blocks, rendered in this order: text → plan → callout → commands → question → actions → response actions. */
export interface TurnResult {
  /** Supports **bold** spans. Streams in word by word. */
  text?: string;
  plan?: string[];
  callout?: CalloutSpec;
  commands?: boolean;
  question?: QuestionSpec;
  actions?: TurnAction[];
  /** The actions above are a decision request, not reusable actions. */
  decision?: DecisionSpec;
  responseActions?: boolean;
}

/**
 * lead → thinking → working → settling → streaming → done (1B)
 *        thinking → settling → streaming → done (1A)
 * `settling` is the beat between work and result: the lead and the working row
 * fade away before the first word of the result appears.
 */
export type TurnPhase =
  | 'lead'
  | 'thinking'
  | 'working'
  | 'settling'
  | 'streaming'
  | 'done'
  | 'stopped';

export interface AssistantTurn {
  id: string;
  role: 'assistant';
  scenarioId: string;
  attempt: number;
  input?: string;
  phase: TurnPhase;
  /** Lead answer ("I'll …"). Only visible while the AI works. */
  lead?: string;
  status: string;
  trace: TraceStep[];
  hasReasoning: boolean;
  startedAt: number;
  workedMs?: number;
  result?: TurnResult;
  revealedBlocks: number;
  /** Reusable actions (Undo, Apply) were used. Decision requests use `decision`. */
  actionsResolved: boolean;
  /** Set once the result asks for a decision. */
  decision?: Decision;
  feedback?: 'up' | 'down';
}

export type AttachmentKind = 'layer' | 'image';

export interface SentAttachment {
  id: string;
  kind: AttachmentKind;
  label: string;
  thumbUrl?: string;
}

export interface UserTurn {
  id: string;
  role: 'user';
  text: string;
  attachments: SentAttachment[];
}

export type ChatTurn = AssistantTurn | UserTurn;
