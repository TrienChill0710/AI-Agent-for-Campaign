'use client';

import { AnimatePresence, motion } from 'motion/react';
import { type ReactNode, useState } from 'react';
import { StreamedText } from '../chat/StreamedText';
import type { QuestionAnswer } from '../engine/types';
import { fioraSwapMotion, useFioraMotion } from '../motion';
import { Disclosure, TraceItem } from '../parts/Disclosure';
import { AnswerBlocks } from './AnswerBlocks';
import styles from './ComposedAssistantTurn.module.css';
import type { ComposedAssistantTurn as Turn } from './useScenarioPlayer';

export interface ComposedAssistantTurnProps {
  turn: Turn;
  onAction: (blockId: string, actionId: string, label?: string) => void;
  onAnswer: (blockId: string, answers: QuestionAnswer[] | 'skip') => void;
  onSelectLayer?: (layerId: string) => void;
  renderCustom?: (blockId: string) => ReactNode;
  /** A newer turn took over: its forms no longer take input. */
  disabled?: boolean;
}

/**
 * One AI turn composed from independent components. Only one waiting state
 * shows at a time:
 *   A · Thinking → Answer (Thinking leaves as the answer arrives)
 *   B · Thinking → Lead + Reasoning → "Worked for Xs" + Answer
 * The waiting states swap in place in one slot, with the status-swap motion.
 */
export function ComposedAssistantTurn({
  turn,
  onAction,
  onAnswer,
  onSelectLayer,
  renderCustom,
  disabled,
}: ComposedAssistantTurnProps) {
  const swap = fioraSwapMotion(useFioraMotion().reduce);
  const { view } = turn;
  const interrupted = view.phase === 'stopped' || view.phase === 'error';
  const at = interrupted ? view.interrupted : view.phase;
  const hadLead = !!view.lead;
  const stoppedLabel = `Stopped after ${view.seconds ?? 0}s`;

  const showThinking = at === 'thinking' && view.phase !== 'stopped';
  const showLeadGroup = at === 'lead' || at === 'reasoning';
  // Done (with a lead), stopped or failed after work: one summary line on top.
  const showSummary =
    (view.phase === 'done' && hadLead) ||
    view.phase === 'stopped' ||
    (view.phase === 'error' && hadLead);
  const summary = view.phase === 'stopped' ? stoppedLabel : `Worked for ${view.seconds ?? 0}s`;

  // Thinking, Lead (+ Reasoning) and the summary line share one slot and
  // swap in place: the old one lifts out of the flow and fades away on top
  // while the new one fades in at its final spot, so nothing is pushed up.
  const slot = showSummary
    ? 'summary'
    : showThinking
      ? 'thinking'
      : showLeadGroup && !interrupted && view.phase !== 'done'
        ? 'lead'
        : undefined;

  return (
    <div className={styles.root}>
      <div className={styles.slot}>
        <AnimatePresence mode='popLayout'>
          {slot && (
            <motion.div key={slot} className={styles.slotItem} {...swap}>
              {slot === 'summary' ? (
                <Row label={summary} working={false} trace={view.trace} />
              ) : slot === 'thinking' ? (
                <Row label='Thinking' working trace={[]} />
              ) : (
                <>
                  {/* The lead's words fade in on their own. */}
                  <StreamedText text={view.lead ?? ''} />
                  <AnimatePresence>
                    {at === 'reasoning' && (
                      <motion.div key='reasoning' className={styles.spaced} {...swap}>
                        <Row label={view.status ?? 'Thinking'} working trace={view.trace} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnswerBlocks
        blocks={view.blocks}
        stagger={200}
        onAction={onAction}
        onAnswer={onAnswer}
        onSelectLayer={onSelectLayer}
        renderCustom={renderCustom}
        spaced={showSummary}
        disabled={disabled}
      />
    </div>
  );
}

function Row({
  label,
  working,
  trace,
}: {
  label: string;
  working: boolean;
  trace: { title: string; detail: string }[];
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Disclosure
      label={label}
      working={working}
      expanded={expanded}
      onExpandedChange={setExpanded}
      canExpand={trace.length > 0}
      showChevron={trace.length > 0}
    >
      {trace.map((step) => (
        <TraceItem key={step.title} title={step.title} detail={step.detail} />
      ))}
    </Disclosure>
  );
}
