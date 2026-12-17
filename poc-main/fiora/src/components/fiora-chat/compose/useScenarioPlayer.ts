'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { QuestionAnswer, SentAttachment } from '../engine/types';
import type { AgentAnswerBlock } from './agent';
import {
  createTurnOrchestrator,
  type TurnOrchestrator,
  type TurnView,
  toRenderBlocks,
} from './orchestrator';
import { FOLLOW_UP, SCENARIOS, type Scenario, TEST_HELP } from './scenarios';
import { needsTimeDivider } from './timeline';

export interface ComposedUserTurn {
  role: 'user';
  id: string;
  text: string;
  at: Date;
  /** A Fiora/Time divider goes above this message. */
  divider: boolean;
  /** Context chips sent with it (the selected image or layers). */
  attachments?: SentAttachment[];
}

export interface ComposedAssistantTurn {
  role: 'assistant';
  id: string;
  scenario: Scenario;
  view: TurnView;
  /** When the turn ended (answer, stop or error). */
  doneAt?: Date;
  /** Bumped by Retry: the turn runs again in place. */
  run: number;
}

export type ComposedTurn = ComposedUserTurn | ComposedAssistantTurn;

function dropBlock(
  setTurns: (update: (list: ComposedTurn[]) => ComposedTurn[]) => void,
  turn: ComposedAssistantTurn,
  blockId: string,
) {
  // The used controls leave; their space folds away. A Completion keeps its sentence.
  setTurns((list) =>
    list.map((item) =>
      item.id === turn.id && item.role === 'assistant'
        ? {
            ...item,
            view: {
              ...item.view,
              blocks: item.view.blocks.flatMap((block) =>
                block.id !== blockId
                  ? [block]
                  : block.type === 'completion'
                    ? [{ ...block, suggestions: [], recovery: undefined }]
                    : [],
              ),
            },
          }
        : item,
    ),
  );
}

/** Appends a user message, with a time divider when it starts a new session. */
function withUser(
  list: ComposedTurn[],
  text: string,
  followUp: boolean,
  before?: Date,
  attachments?: SentAttachment[],
) {
  const at = new Date();
  const previousUser = list.findLast((turn) => turn.role === 'user');
  const lastAssistant = list.findLast((turn) => turn.role === 'assistant');
  const divider = needsTimeDivider({
    at,
    // `before`: the last message of the chat these test turns continue.
    previousUserAt: previousUser?.role === 'user' ? previousUser.at : before,
    lastAnswerAt: lastAssistant?.role === 'assistant' ? lastAssistant.doneAt : before,
    followUp,
  });
  return [...list, { role: 'user' as const, id: newId(), text, at, divider, attachments }];
}

/**
 * Simulates the user having been away: the chat so far moves back in time so
 * its last answer ended `doneMinutesAgo`. Only an empty chat gets a seeded
 * old turn, so there is something to come back to.
 */
function awayFrom(list: ComposedTurn[], scenario: Scenario): ComposedTurn[] {
  const earlier = scenario.earlier;
  if (!earlier) return list;
  if (!list.length) return earlierTurns(scenario);
  const lastDone = list.findLast((turn) => turn.role === 'assistant' && turn.doneAt);
  const end =
    lastDone?.role === 'assistant' && lastDone.doneAt ? lastDone.doneAt.getTime() : Date.now();
  const shift = end - (Date.now() - earlier.doneMinutesAgo * 60_000);
  const back = (date: Date) => new Date(date.getTime() - shift);
  return list.map((turn) =>
    turn.role === 'user'
      ? { ...turn, at: back(turn.at) }
      : { ...turn, doneAt: turn.doneAt && back(turn.doneAt) },
  );
}

/** A finished turn from a while ago, for an empty chat. */
function earlierTurns(scenario: Scenario): ComposedTurn[] {
  const earlier = scenario.earlier;
  if (!earlier) return [];
  const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000);
  const blocks: AgentAnswerBlock[] = [{ type: 'text', text: earlier.reply }];
  return [
    {
      role: 'user',
      id: newId(),
      text: earlier.user,
      at: ago(earlier.userMinutesAgo),
      divider: true,
    },
    {
      role: 'assistant',
      id: newId(),
      scenario,
      run: 0,
      doneAt: ago(earlier.doneMinutesAgo),
      view: {
        phase: 'done',
        trace: [],
        blocks: [
          ...toRenderBlocks(blocks),
          { id: 'response', type: 'responseActions', copyText: earlier.reply },
        ],
      },
    },
  ];
}

let nextId = 0;
const newId = () => `composed-${++nextId}`;

/** `/test`, `/test <id>` → the scenario to run; anything else → undefined. */
export function scenarioForCommand(text: string): Scenario | undefined {
  const match = text.trim().match(/^\/test(?:\s+(\S+))?\s*$/i);
  if (!match) return undefined;
  return SCENARIOS.find((item) => item.id === match[1]?.toLowerCase()) ?? TEST_HELP;
}

/**
 * Plays scripted agents through the orchestrator. A scenario only sends
 * agent events on a clock; order, pacing and block rules come from the
 * orchestrator, exactly as they would for a real agent.
 */
export interface ScenarioPlayerOptions {
  /** Picks the scenario a button leads to, when it depends on the host (e.g. a layer got unlocked). */
  resolveNext?: (scenario: Scenario, actionId: string) => string | undefined;
}

export function useScenarioPlayer({ resolveNext }: ScenarioPlayerOptions = {}) {
  const [turns, setTurns] = useState<ComposedTurn[]>([]);
  const [running, setRunning] = useState(false);
  const current = useRef<{ orchestrator: TurnOrchestrator; timers: number[] }>(undefined);

  const halt = useCallback(() => {
    const job = current.current;
    if (!job) return;
    for (const timer of job.timers) window.clearTimeout(timer);
    current.current = undefined;
    return job;
  }, []);

  useEffect(
    () => () => {
      const job = halt();
      job?.orchestrator.dispose();
    },
    [halt],
  );

  const before = useRef<Date>(undefined);

  /** Runs `scenario` into the assistant turn `turnId` (already in the list). */
  const start = useCallback(
    (scenario: Scenario, turnId: string) => {
      const orchestrator = createTurnOrchestrator((view) => {
        const ended = view.phase === 'done' || view.phase === 'stopped' || view.phase === 'error';
        setTurns((list) =>
          list.map((turn) =>
            turn.id === turnId && turn.role === 'assistant'
              ? { ...turn, view, doneAt: ended ? (turn.doneAt ?? new Date()) : undefined }
              : turn,
          ),
        );
        if (ended && current.current?.orchestrator === orchestrator) {
          halt();
          setRunning(false);
        }
      });
      const timers = scenario.events.map(({ at, event }) =>
        window.setTimeout(() => orchestrator.send(event), at),
      );
      current.current = { orchestrator, timers };
      setRunning(true);
    },
    [halt],
  );

  const play = useCallback(
    (scenario: Scenario, userText: string, followUp = false, attachments?: SentAttachment[]) => {
      halt()?.orchestrator.stop();
      const turnId = newId();
      setTurns((list) => [
        ...withUser(
          scenario.earlier ? awayFrom(list, scenario) : list,
          userText,
          followUp,
          before.current,
          attachments,
        ),
        {
          role: 'assistant',
          id: turnId,
          scenario,
          run: 0,
          view: { phase: 'thinking', trace: [], blocks: [] },
        },
      ]);
      start(scenario, turnId);
    },
    [halt, start],
  );

  /** Retry: the same turn runs again in place, from Thinking. */
  const retry = useCallback(
    (turn: ComposedAssistantTurn) => {
      halt()?.orchestrator.stop();
      setTurns((list) =>
        list.map((item) =>
          item.id === turn.id && item.role === 'assistant'
            ? {
                ...item,
                run: item.run + 1,
                doneAt: undefined,
                view: { phase: 'thinking', trace: [], blocks: [] },
              }
            : item,
        ),
      );
      start(turn.scenario, turn.id);
    },
    [halt, start],
  );

  /** Handles `/test …`. Returns false for anything else. */
  const run = useCallback(
    /** `earlierAt`: when the chat these turns continue last had a message. */
    (text: string, earlierAt?: Date) => {
      before.current = earlierAt;
      const scenario = scenarioForCommand(text);
      if (!scenario) {
        // Plain text keeps a test chat going, so time dividers can be checked.
        if (!turns.length || !text.trim()) return false;
        play(FOLLOW_UP, text.trim());
        return true;
      }
      // The bubble shows the scenario's user message, as if typed.
      play(scenario, scenario === TEST_HELP ? text.trim() : scenario.user, false, scenario.attach);
      return true;
    },
    [turns, play],
  );

  const stop = useCallback(() => {
    halt()?.orchestrator.stop();
    setRunning(false);
  }, [halt]);

  /** A button counts as the user sending its label; Retry runs the turn again. */
  const press = useCallback(
    (turnId: string, blockId: string, actionId: string, pressed?: string) => {
      const turn = turns.find((item) => item.id === turnId);
      if (!turn || turn.role !== 'assistant') return;
      if (actionId === 'retry') return retry(turn);
      const block = turn.view.blocks.find((item) => item.id === blockId);
      const buttons =
        block?.type === 'actions'
          ? block.actions
          : block?.type === 'completion'
            ? [...block.suggestions, ...(block.recovery ? [block.recovery] : [])]
            : [];
      const label = pressed ?? buttons.find((action) => action.id === actionId)?.label ?? actionId;
      dropBlock(setTurns, turn, blockId);
      const nextId = resolveNext?.(turn.scenario, actionId) ?? turn.scenario.next?.[actionId];
      const next = SCENARIOS.find((item) => item.id === nextId);
      if (next) play(next, label, true);
      else setTurns((list) => withUser(list, label, true));
    },
    [turns, play, retry, resolveNext],
  );

  const answer = useCallback(
    (turnId: string, blockId: string, answers: QuestionAnswer[] | 'skip') => {
      const turn = turns.find((item) => item.id === turnId);
      if (!turn || turn.role !== 'assistant') return;
      const text =
        answers === 'skip'
          ? 'Skip'
          : answers
              .flatMap((item) => [...item.selected, item.custom.trim()])
              .filter(Boolean)
              .join(', ') || 'Skip';
      dropBlock(setTurns, turn, blockId);
      const next = SCENARIOS.find((item) => item.id === turn.scenario.next?.answer);
      if (next) play(next, text, true);
      else setTurns((list) => withUser(list, text, true));
    },
    [turns, play],
  );

  const reset = useCallback(() => {
    halt()?.orchestrator.dispose();
    setRunning(false);
    setTurns([]);
  }, [halt]);

  /** Plays `scenario` as if the user sent `text` with `attachments` (a host trigger). */
  const send = useCallback(
    (scenario: Scenario, text: string, attachments?: SentAttachment[]) =>
      play(scenario, text, false, attachments),
    [play],
  );

  return { turns, running, run, send, stop, press, answer, reset };
}

export type ScenarioPlayer = ReturnType<typeof useScenarioPlayer>;
