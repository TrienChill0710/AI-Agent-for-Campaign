'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { FIORA_BLOCK_STAGGER_MS, FIORA_WORD_FADE_MS, FIORA_WORD_STAGGER_MS } from '../motion';
import { resultBlocks } from './blocks';
import {
  classifyPrompt,
  decisionFromResult,
  isPending,
  matchOptions,
  resolveDecision,
} from './decisions';
import { countWords } from './richText';
import { formatAnswers } from './format';
import { resolveCommand, SCENARIOS, type ScenarioContext } from './scenarios';
import type {
  AssistantTurn,
  ChatTurn,
  DecisionState,
  QuestionAnswer,
  SentAttachment,
  TurnResult,
  UserTurn,
} from './types';

const THINKING_MS = [1000, 1800] as const;
const STEP_MS = [1000, 1400] as const;
/** Time for text to finish its word-by-word fade before the next part starts. */
const textFadeMs = (text: string | undefined) =>
  Math.max(0, countWords(text) - 1) * FIORA_WORD_STAGGER_MS + FIORA_WORD_FADE_MS;
/** "Thinking" fades out fully before the lead answer starts. */
const AFTER_THINKING_MS = 360;
/** Pause after the lead answer before the first reasoning status fades in. */
const AFTER_LEAD_MS = 400;
/** Lead and working row fade out (then fold) before the result starts (1B / 1A). */
const SETTLE_REASONING_MS = 640;
const SETTLE_QUICK_MS = 380;
/** Pause between the last word of the text and the first block under it. */
const AFTER_TEXT_MS = 200;

let idSeed = 0;
const nextId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${(idSeed++).toString(36)}`;

const randomBetween = ([min, max]: readonly [number, number]) =>
  Math.round(min + Math.random() * (max - min));

class StopSignal extends Error {}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new StopSignal());
      return;
    }
    const timer = window.setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer);
        reject(new StopSignal());
      },
      { once: true },
    );
  });
}

function freshAssistantTurn(
  scenarioId: string,
  ctx: ScenarioContext,
  id = nextId('a'),
): AssistantTurn {
  return {
    id,
    role: 'assistant',
    scenarioId,
    attempt: ctx.attempt,
    input: ctx.input,
    phase: 'thinking',
    status: 'Thinking',
    trace: [],
    hasReasoning: false,
    startedAt: Date.now(),
    revealedBlocks: 0,
    actionsResolved: false,
  };
}

/** A revised request says what changed before it asks again. */
function withRevision(result: TurnResult, revisedFor: string | undefined): TurnResult {
  if (!revisedFor) return result;
  const note = `Updated for “${revisedFor}”.`;
  return { ...result, text: result.text ? `${note} ${result.text}` : note };
}

/** What the canvas looks like now: a key to compare and the selected layer names. */
export interface CanvasSnapshot {
  key: string;
  selection: string[];
}

export interface FioraChatOptions {
  /** Read when a request starts and again before a canvas-dependent action runs. */
  canvas?: () => CanvasSnapshot;
}

export interface FioraChat {
  turns: ChatTurn[];
  isRunning: boolean;
  send: (text: string, attachments?: SentAttachment[]) => void;
  stop: () => void;
  runAction: (turnId: string, actionId: string) => void;
  answerQuestion: (turnId: string, answers: QuestionAnswer[] | 'skip') => void;
  retry: (turnId: string) => void;
  setFeedback: (turnId: string, feedback: 'up' | 'down' | undefined) => void;
}

/**
 * Mock chat engine for /fiora-chat. Plays a scenario with realistic delays and
 * exposes Stop, actions, question answers and retry. One reply runs at a time.
 */
export function useFioraChat({ canvas }: FioraChatOptions = {}): FioraChat {
  const canvasRef = useRef(canvas);
  canvasRef.current = canvas;
  const readCanvas = useCallback(
    (): CanvasSnapshot => canvasRef.current?.() ?? { key: '', selection: [] },
    [],
  );
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [runningId, setRunningId] = useState<string | null>(null);
  const runRef = useRef<{ controller: AbortController; turnId: string } | null>(null);
  const turnsRef = useRef(turns);
  turnsRef.current = turns;

  const patch = useCallback(
    (
      id: string,
      update: Partial<AssistantTurn> | ((turn: AssistantTurn) => Partial<AssistantTurn>),
    ) => {
      setTurns((prev) =>
        prev.map((turn) =>
          turn.id === id && turn.role === 'assistant'
            ? { ...turn, ...(typeof update === 'function' ? update(turn) : update) }
            : turn,
        ),
      );
    },
    [],
  );

  /**
   * The one place a decision request changes state. Only a pending request
   * moves, and only to a resolved state; resolved states are final.
   */
  const settle = useCallback((turnId: string, to: DecisionState, note?: string) => {
    setTurns((prev) =>
      prev.map((turn) =>
        turn.id === turnId && turn.role === 'assistant' && isPending(turn.decision)
          ? { ...turn, decision: resolveDecision(turn.decision, to, note) }
          : turn,
      ),
    );
  }, []);

  /** Shows a result; if it asks for a decision, any older pending one is superseded. */
  const showResult = useCallback(
    (turnId: string, result: TurnResult) => {
      const decision = decisionFromResult(result, readCanvas().key);
      setTurns((prev) =>
        prev.map((turn) => {
          if (turn.role !== 'assistant') return turn;
          if (turn.id === turnId) return { ...turn, phase: 'streaming', result, decision };
          if (decision && isPending(turn.decision)) {
            return { ...turn, decision: resolveDecision(turn.decision, 'superseded') };
          }
          return turn;
        }),
      );
    },
    [readCanvas],
  );

  const play = useCallback(
    async (turnId: string, scenarioId: string, ctx: ScenarioContext) => {
      const scenario = SCENARIOS[scenarioId] ?? SCENARIOS.unknown;
      const controller = new AbortController();
      const { signal } = controller;
      runRef.current = { controller, turnId };
      setRunningId(turnId);
      const startedAt = performance.now();

      try {
        // ① always think first
        await sleep(randomBetween(THINKING_MS), signal);

        const steps = scenario.steps ?? [];
        if (scenario.lead && steps.length > 0) {
          // ② "Thinking" fades out, then the lead answer fades in
          patch(turnId, { phase: 'lead', hasReasoning: true });
          await sleep(AFTER_THINKING_MS, signal);
          patch(turnId, { lead: scenario.lead });
          await sleep(textFadeMs(scenario.lead), signal);
          // ③ reasoning statuses fade in under it, one at a time
          await sleep(AFTER_LEAD_MS, signal);
          for (const step of steps) {
            patch(turnId, { phase: 'working', status: step.status });
            await sleep(randomBetween(scenario.stepMs ?? STEP_MS), signal);
            patch(turnId, (turn) => ({
              trace: [...turn.trace, { title: step.title, detail: step.detail }],
            }));
          }
          // ④ lead folds away, row settles on "Worked for Xs"
          patch(turnId, { phase: 'settling', workedMs: performance.now() - startedAt });
          await sleep(SETTLE_REASONING_MS, signal);
        } else {
          patch(turnId, { phase: 'settling', workedMs: performance.now() - startedAt });
          await sleep(SETTLE_QUICK_MS, signal);
        }

        // ⑤ result text, then each block in turn
        const result = withRevision(scenario.result(ctx), ctx.revisedFor);
        showResult(turnId, result);

        await sleep(textFadeMs(result.text), signal);

        const blocks = resultBlocks(result).length;
        if (blocks > 0) await sleep(AFTER_TEXT_MS, signal);
        for (let block = 1; block <= blocks; block += 1) {
          patch(turnId, { revealedBlocks: block });
          if (block < blocks) await sleep(FIORA_BLOCK_STAGGER_MS, signal);
        }

        patch(turnId, { phase: 'done' });
      } catch (error) {
        if (!(error instanceof StopSignal)) throw error;
        patch(turnId, (turn) => ({
          phase: 'stopped',
          workedMs: performance.now() - startedAt,
          // Keep what already streamed; drop blocks that never appeared.
          result: turn.result ? { text: turn.result.text } : undefined,
          decision: undefined,
        }));
      } finally {
        if (runRef.current?.turnId === turnId) {
          runRef.current = null;
          setRunningId(null);
        }
      }
    },
    [patch, showResult],
  );

  const start = useCallback(
    (scenarioId: string, baseCtx: ScenarioContext, before: ChatTurn[] = []) => {
      const ctx = { ...baseCtx, selection: readCanvas().selection };
      const turn = freshAssistantTurn(scenarioId, ctx);
      setTurns((prev) => [...prev, ...before, turn]);
      void play(turn.id, scenarioId, ctx);
    },
    [play, readCanvas],
  );

  const isBusy = useCallback(() => runRef.current !== null, []);

  const pendingTurn = useCallback(
    () =>
      turnsRef.current.findLast(
        (turn): turn is AssistantTurn => turn.role === 'assistant' && isPending(turn.decision),
      ),
    [],
  );

  /**
   * A new prompt while a request is pending: answer, clarify, change or leave
   * it. Test mode reads intent with keywords (see classifyPrompt). A prompt is
   * never taken as confirmation: a typed "yes" asks for the button instead.
   */
  const send = useCallback(
    (text: string, attachments: SentAttachment[] = []) => {
      if (isBusy()) return;
      const userTurn: UserTurn = { id: nextId('u'), role: 'user', text, attachments };
      const pending = pendingTurn();
      if (pending?.decision) {
        const { decision, result, scenarioId } = pending;
        const question = result?.question;
        const followUps = SCENARIOS[scenarioId]?.followUps ?? {};
        const labelOf = (id?: string) => result?.actions?.find((action) => action.id === id)?.label;
        switch (classifyPrompt(text, question)) {
          case 'answer': {
            settle(pending.id, 'confirmed');
            const input = matchOptions(text, question).join(', ');
            start(followUps.answer ?? 'unknown', { attempt: 1, input }, [userTurn]);
            return;
          }
          case 'decline': {
            settle(pending.id, 'declined', labelOf(decision.declineId));
            const next = question ? 'declined-note' : followUps[decision.declineId ?? ''];
            start(next ?? 'declined-note', { attempt: 1 }, [userTurn]);
            return;
          }
          case 'affirm':
            start('needs-button', { attempt: 1, input: labelOf(decision.confirmId) }, [userTurn]);
            return;
          case 'clarify':
            start('clarify', { attempt: 1, input: question ? 'question' : 'action' }, [userTurn]);
            return;
          case 'modify':
            settle(pending.id, 'superseded');
            start(scenarioId, { attempt: 1, revisedFor: text }, [userTurn]);
            return;
          case 'abandon':
            settle(pending.id, 'dismissed');
            break;
        }
      }
      start(resolveCommand(text), { attempt: 1 }, [userTurn]);
    },
    [isBusy, pendingTurn, settle, start],
  );

  const stop = useCallback(() => {
    runRef.current?.controller.abort();
  }, []);

  const findAssistant = useCallback(
    (turnId: string) =>
      turnsRef.current.find(
        (turn): turn is AssistantTurn => turn.id === turnId && turn.role === 'assistant',
      ),
    [],
  );

  const retry = useCallback(
    (turnId: string) => {
      const turn = findAssistant(turnId);
      if (!turn || isBusy()) return;
      const ctx = { attempt: turn.attempt + 1, input: turn.input };
      setTurns((prev) =>
        prev.map((item) =>
          item.id === turnId ? freshAssistantTurn(turn.scenarioId, ctx, turnId) : item,
        ),
      );
      void play(turnId, turn.scenarioId, ctx);
    },
    [findAssistant, isBusy, play],
  );

  const runAction = useCallback(
    (turnId: string, actionId: string) => {
      const turn = findAssistant(turnId);
      if (!turn || isBusy()) return;
      const followUp = SCENARIOS[turn.scenarioId]?.followUps?.[actionId];

      // A decision request: settle it centrally, revalidating the canvas first.
      if (turn.decision) {
        const { decision } = turn;
        if (!isPending(decision)) return;
        const label = turn.result?.actions?.find((action) => action.id === actionId)?.label;
        if (actionId === decision.confirmId) {
          if (decision.canvasKey !== undefined && decision.canvasKey !== readCanvas().key) {
            settle(turnId, 'expired');
            start('expired-note', { attempt: 1 });
            return;
          }
          settle(turnId, 'confirmed', label);
        } else {
          settle(turnId, 'declined', label);
        }
        if (followUp) start(followUp, { attempt: 1 });
        return;
      }

      // Reusable actions (Undo, Apply, Retry).
      if (turn.actionsResolved) return;
      if (actionId === 'retry') {
        retry(turnId);
        return;
      }
      patch(turnId, { actionsResolved: true });
      if (followUp) start(followUp, { attempt: 1 });
    },
    [findAssistant, isBusy, patch, readCanvas, retry, settle, start],
  );

  const answerQuestion = useCallback(
    (turnId: string, answers: QuestionAnswer[] | 'skip') => {
      const turn = findAssistant(turnId);
      if (!turn || !isPending(turn.decision) || isBusy()) return;
      settle(turnId, answers === 'skip' ? 'declined' : 'confirmed');
      const input = answers === 'skip' ? undefined : formatAnswers(answers);
      const userTurn: UserTurn = {
        id: nextId('u'),
        role: 'user',
        text: input ?? 'Skipped',
        attachments: [],
      };
      const followUp =
        SCENARIOS[turn.scenarioId]?.followUps?.[answers === 'skip' ? 'skip' : 'answer'];
      if (followUp) start(followUp, { attempt: 1, input }, [userTurn]);
      else setTurns((prev) => [...prev, userTurn]);
    },
    [findAssistant, isBusy, settle, start],
  );

  const setFeedback = useCallback(
    (turnId: string, feedback: 'up' | 'down' | undefined) => patch(turnId, { feedback }),
    [patch],
  );

  useEffect(() => () => runRef.current?.controller.abort(), []);

  return {
    turns,
    isRunning: runningId !== null,
    send,
    stop,
    runAction,
    answerQuestion,
    retry,
    setFeedback,
  };
}
