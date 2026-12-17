import {
  type AgentAnswerBlock,
  type AgentButton,
  type AgentEvent,
  awaitsDecision,
  validateAnswer,
} from './agent';
import type { AnswerBlock } from './types';

/** Minimum time on screen, so nothing flashes. Faster events wait their turn. */
export const MIN_THINKING_MS = 600;
export const MIN_LEAD_MS = 800;
export const MIN_STATUS_MS = 700;
/** No answer after this much silence counts as a system error. */
export const SILENCE_TIMEOUT_MS = 60_000;
const DEFAULT_LEAD = 'Working on it.';

export type TurnPhase = 'thinking' | 'lead' | 'reasoning' | 'done' | 'stopped' | 'error';

export interface TurnView {
  phase: TurnPhase;
  lead?: string;
  status?: string;
  trace: { title: string; detail: string }[];
  /** "Worked for Xs" / "Stopped after Xs": seconds from send. */
  seconds?: number;
  /** The phase Stop or an error interrupted. */
  interrupted?: 'thinking' | 'lead' | 'reasoning';
  blocks: AnswerBlock[];
}

/** Agent answer blocks → the chat's component blocks (buttons become an Actions row). */
export function toRenderBlocks(blocks: AgentAnswerBlock[]): AnswerBlock[] {
  const actions = (id: string, buttons: AgentButton[]): AnswerBlock[] =>
    buttons.length
      ? [
          {
            id,
            type: 'actions',
            actions: buttons.map((button) => ({
              id: button.action,
              label: button.label,
              role: button.role,
            })),
          },
        ]
      : [];
  return blocks.flatMap((block, index): AnswerBlock[] => {
    const id = `${block.type}-${index}`;
    switch (block.type) {
      case 'text':
        return [{ id, type: 'text', text: block.text }];
      case 'textLayer':
        return [
          {
            id,
            type: 'layerText',
            parts: block.parts.map((part) =>
              typeof part === 'string' ? part : { layerId: part.id, label: part.layer },
            ),
          },
        ];
      case 'actions':
        return actions(id, block.buttons);
      case 'plan':
        return [
          { id: `${id}-intro`, type: 'text', text: block.intro },
          { id, type: 'plan', items: block.items },
          ...actions(`${id}-actions`, block.buttons),
        ];
      case 'question':
        return [
          {
            id,
            type: 'question',
            spec: {
              steps: [block, ...(block.more ?? [])].map((step, stepIndex) => ({
                id: `step-${stepIndex}`,
                question: step.question,
                mode: step.control === 'checkbox' ? 'multi' : 'single',
                options: step.options,
              })),
            },
          },
        ];
      case 'callout':
        return [
          {
            id,
            type: 'callout',
            tone: block.tone === 'confirm' ? 'default' : block.tone,
            title: block.title,
            body: block.body,
          },
          ...actions(`${id}-actions`, block.buttons),
        ];
      case 'completion':
        return [
          {
            id,
            type: 'completion',
            text: block.text,
            recovery: block.recovery && { id: block.recovery.action, label: block.recovery.label },
            suggestions: (block.suggestions ?? []).map((button) => ({
              id: button.action,
              label: button.label,
            })),
          },
        ];
      case 'form':
        return [{ id, type: 'form', question: block.question, form: block.form }];
      case 'custom':
        return [{ id: block.id, type: 'custom' }];
      default:
        return [];
    }
  });
}

function plainText(blocks: AgentAnswerBlock[]) {
  return blocks
    .map((block) =>
      block.type === 'text' || block.type === 'completion'
        ? block.text
        : block.type === 'textLayer'
          ? block.parts.map((part) => (typeof part === 'string' ? part : part.layer)).join(' ')
          : '',
    )
    .filter(Boolean)
    .join('\n\n')
    .replaceAll('**', '');
}

/**
 * Runs one turn. The agent may send events in any order and at any speed;
 * the user only ever sees flow A (Thinking → Answer) or flow B (Thinking →
 * Lead → Reasoning → Worked for + Answer), each state held long enough to read.
 */
export function createTurnOrchestrator(onChange: (view: TurnView) => void) {
  const startedAt = performance.now();
  let view: TurnView = { phase: 'thinking', trace: [], blocks: [] };
  let readyAt = startedAt + MIN_THINKING_MS;
  const queue: AgentEvent[] = [];
  let timer: number | undefined;
  let silence: number | undefined;
  const ended = () => view.phase === 'done' || view.phase === 'stopped' || view.phase === 'error';
  const seconds = () => Math.max(1, Math.round((performance.now() - startedAt) / 1000));
  const set = (change: Partial<TurnView>) => {
    view = { ...view, ...change };
    onChange(view);
  };
  const working = () =>
    view.phase === 'thinking' || view.phase === 'lead' || view.phase === 'reasoning'
      ? view.phase
      : undefined;

  function fail(message: string) {
    if (ended()) return;
    end();
    set({
      phase: 'error',
      interrupted: working(),
      seconds: seconds(),
      blocks: toRenderBlocks([
        {
          type: 'callout',
          tone: 'error',
          title: 'Something went wrong',
          body: message,
          buttons: [{ label: 'Retry', role: 'secondary', action: 'retry' }],
        },
      ]),
    });
  }

  function armSilence() {
    window.clearTimeout(silence);
    silence = window.setTimeout(
      () => fail(`No answer after ${SILENCE_TIMEOUT_MS / 1000}s.`),
      SILENCE_TIMEOUT_MS,
    );
  }

  function end() {
    queue.length = 0;
    window.clearTimeout(timer);
    window.clearTimeout(silence);
    timer = undefined;
  }

  function apply(event: AgentEvent) {
    const now = performance.now();
    switch (event.type) {
      case 'lead':
        if (view.phase !== 'thinking') return; // only one Lead
        set({ phase: 'lead', lead: event.text });
        readyAt = now + MIN_LEAD_MS;
        return;
      case 'step':
        if (view.phase === 'thinking') {
          // A step with no lead: put a default lead first, then the step waits its turn.
          set({ phase: 'lead', lead: DEFAULT_LEAD });
          readyAt = now + MIN_LEAD_MS;
          queue.unshift(event);
          return;
        }
        set({
          phase: 'reasoning',
          status: event.status,
          trace: [...view.trace, { title: event.title, detail: event.detail ?? '' }],
        });
        readyAt = now + MIN_STATUS_MS;
        return;
      case 'answer': {
        const problem = validateAnswer(event.blocks);
        if (problem) return fail(`Answer rejected: ${problem}`);
        const blocks = toRenderBlocks(event.blocks);
        if (!awaitsDecision(event.blocks))
          blocks.push({
            id: 'response',
            type: 'responseActions',
            copyText: plainText(event.blocks),
            retry: true,
          });
        end();
        set({ phase: 'done', seconds: seconds(), blocks });
        return;
      }
      case 'error':
        return fail(event.message);
      case 'note':
        return;
    }
  }

  function pump() {
    if (timer !== undefined || ended()) return;
    const event = queue[0];
    if (!event) return;
    const wait = readyAt - performance.now();
    if (wait > 0) {
      timer = window.setTimeout(() => {
        timer = undefined;
        pump();
      }, wait);
      return;
    }
    queue.shift();
    apply(event);
    pump();
  }

  armSilence();
  onChange(view);

  return {
    send(event: AgentEvent) {
      if (ended()) return; // nothing after the answer
      armSilence();
      if (event.type === 'note') {
        // Trace only, never shown outside; no need to wait.
        set({ trace: [...view.trace, { title: 'Note', detail: event.text }] });
        return;
      }
      queue.push(event);
      pump();
    },
    stop() {
      if (ended()) return;
      const interrupted = working();
      end();
      set({ phase: 'stopped', interrupted, seconds: seconds() });
    },
    dispose: end,
    get ended() {
      return ended();
    },
  };
}

export type TurnOrchestrator = ReturnType<typeof createTurnOrchestrator>;
