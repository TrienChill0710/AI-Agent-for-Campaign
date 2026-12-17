'use client';

import { AnimatePresence, motion } from 'motion/react';
import { isPending } from '../engine/decisions';
import { type ReactNode, useEffect, useState } from 'react';
import { type ResultBlockKey, resultBlocks } from '../engine/blocks';
import { formatWorkedFor } from '../engine/format';
import { plainText } from '../engine/richText';
import type { AssistantTurn, QuestionAnswer } from '../engine/types';
import { fioraTween, useFioraBlockMotion, useFioraMotion } from '../motion';
import { Callout } from '../parts/Callout';
import { Disclosure, TraceItem } from '../parts/Disclosure';
import { FioraButton } from '../parts/FioraButton';
import { PlanList } from '../parts/PlanList';
import { QuestionCard } from '../parts/QuestionCard';
import { ResponseActions } from '../parts/ResponseActions';
import styles from './AssistantMessage.module.css';
import { CommandList } from './CommandList';
import { StreamedText } from './StreamedText';

export interface AssistantMessageProps {
  turn: AssistantTurn;
  /** Another reply is running: buttons wait. */
  busy: boolean;
  onAction: (actionId: string) => void;
  onAnswer: (answers: QuestionAnswer[] | 'skip') => void;
  onFeedback: (feedback: 'up' | 'down' | undefined) => void;
  onRunCommand: (command: string) => void;
}

/**
 * One Fiora reply, one piece at a time, always thinking first.
 * 1B: ① "Thinking" → ② it fades out, lead answer streams in → ③ reasoning
 *     statuses under it → ④ lead and status row fade out together, then
 *     fold → ⑤ "Worked for Xs" and the result fade in together.
 * 1A: "Thinking" → it fades out → result. No "Worked for".
 * Every part fades in softly and fades out fully before its space closes.
 */
export function AssistantMessage({
  turn,
  busy,
  onAction,
  onAnswer,
  onFeedback,
  onRunCommand,
}: AssistantMessageProps) {
  const { d, shift } = useFioraMotion();
  const [expanded, setExpanded] = useState(false);
  const working = turn.phase === 'thinking' || turn.phase === 'working';
  const showLead = Boolean(turn.lead) && (turn.phase === 'lead' || working);

  // Steps fold back into the row when the work is done.
  useEffect(() => {
    if (!working) setExpanded(false);
  }, [working]);

  const disclosureLabel = (() => {
    if (turn.phase === 'thinking') return 'Thinking';
    if (turn.phase === 'working') return turn.status;
    if (turn.phase === 'stopped') return 'Stopped';
    return `Worked for ${formatWorkedFor(turn.workedMs ?? 0)}`;
  })();
  // When the work ends (settling), the lead and the status row fade out
  // together; only once they are gone do "Worked for Xs" and the answer fade in.
  const settled = turn.phase === 'streaming' || turn.phase === 'done';
  const showDisclosure = working || turn.phase === 'stopped' || (turn.hasReasoning && settled);
  const disclosureKey = working ? 'working' : turn.phase === 'stopped' ? 'stopped' : 'settled';

  const result = turn.result;
  const blocks = resultBlocks(result);
  const isVisible = (key: ResultBlockKey) => blocks.indexOf(key) < turn.revealedBlocks;

  // Controls stay only while their request is pending; once it is resolved or
  // invalidated they fade out and their space folds away. Nothing replaces them.
  const decision = turn.decision;
  const decisionOpen = !decision || isPending(decision);

  // Blocks enter and leave the shared Fiora way (see useFioraBlockMotion).
  const { blockMotion, fadeThenFold } = useFioraBlockMotion();

  /**
   * A result block. The AnimatePresence always stays mounted, so a block that
   * goes away (resolved, or the whole turn retried) fades out and folds
   * instead of vanishing in one frame. `enter`: 'fade' rises and fades in;
   * 'rise' only rises (its children fade themselves); 'none' appears as is
   * (words fade themselves).
   */
  const section = <T,>(
    key: string,
    value: T | undefined | null | false,
    show: boolean,
    render: (value: T) => ReactNode,
    enter: 'fade' | 'rise' | 'none' = 'fade',
  ) => (
    <AnimatePresence initial={false}>
      {value && show ? (
        <motion.div
          key={key}
          className={styles.section}
          {...blockMotion}
          initial={enter === 'fade' ? blockMotion.initial : enter === 'rise' ? { y: shift } : false}
        >
          {render(value)}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  return (
    <div className={styles.root}>
      <AnimatePresence initial={false}>
        {showLead && (
          <motion.div
            key='lead'
            className={styles.lead}
            // Words fade in on their own; the wrapper only handles the exit.
            initial={false}
            animate={{ opacity: 1, height: 'auto' }}
            exit={fadeThenFold}
          >
            <div className={styles.leadText}>
              <StreamedText text={turn.lead ?? ''} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animate on first mount too, so "Thinking" fades in with a new reply. */}
      <AnimatePresence mode='wait'>
        {showDisclosure && (
          <motion.div
            key={disclosureKey}
            className={styles.disclosure}
            initial={{ opacity: 0, y: shift }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: fioraTween(d('soft')) }}
            transition={fioraTween(d('soft'))}
          >
            <Disclosure
              label={disclosureLabel}
              working={working}
              expanded={expanded}
              onExpandedChange={setExpanded}
              canExpand={turn.trace.length > 0}
              showChevron={turn.phase !== 'thinking'}
            >
              {turn.trace.map((step) => (
                <TraceItem key={step.title} title={step.title} detail={step.detail} />
              ))}
            </Disclosure>
          </motion.div>
        )}
      </AnimatePresence>

      {section(
        'text',
        result?.text,
        true,
        (text) => (
          <StreamedText text={text} />
        ),
        'none',
      )}

      {section('plan', result?.plan, isVisible('plan'), (plan) => (
        <PlanList items={plan} />
      ))}

      {section('callout', result?.callout, isVisible('callout'), (callout) => (
        <Callout {...callout} />
      ))}

      {section('commands', result?.commands, isVisible('commands'), () => (
        <CommandList onRun={onRunCommand} disabled={busy} />
      ))}

      {section('question', result?.question, isVisible('question') && decisionOpen, (question) => (
        <QuestionCard
          spec={question}
          disabled={busy}
          onSubmit={onAnswer}
          onSkip={() => onAnswer('skip')}
        />
      ))}

      {section(
        'actions',
        result?.actions,
        isVisible('actions') && (decision ? decisionOpen : !turn.actionsResolved),
        (actions) => (
          <div className={styles.actions}>
            {actions.map((action) => (
              <FioraButton
                key={action.id}
                emphasis={action.role}
                isDisabled={busy}
                onPress={() => onAction(action.id)}
              >
                {action.label}
              </FioraButton>
            ))}
          </div>
        ),
      )}

      {section(
        'response',
        result?.responseActions,
        isVisible('responseActions'),
        () => (
          <ResponseActions
            onCopy={() => void navigator.clipboard?.writeText(plainText(result?.text ?? ''))}
            feedback={turn.feedback}
            onFeedback={onFeedback}
          />
        ),
        'rise',
      )}
    </div>
  );
}
