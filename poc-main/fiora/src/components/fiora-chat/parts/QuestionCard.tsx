'use client';

import { Check } from 'lucide-react';
import { AnimatePresence, motion, useIsPresent } from 'motion/react';
import { useEffect, useState } from 'react';
import {
  Checkbox,
  CheckboxGroup,
  Input,
  Radio,
  RadioGroup,
  TextField,
} from 'react-aria-components';
import type { QuestionAnswer, QuestionSpec, QuestionStep } from '../engine/types';
import { fioraSwapMotion, fioraTween, useFioraMotion } from '../motion';
import { FioraButton } from './FioraButton';
import styles from './QuestionCard.module.css';
import { useElementHeight } from './useElementHeight';

export interface QuestionCardProps {
  spec: QuestionSpec;
  onSubmit: (answers: QuestionAnswer[]) => void;
  onSkip: () => void;
  disabled?: boolean;
  /** Start on a given step / with given answers, for the component gallery. */
  initialStep?: number;
  initialAnswers?: QuestionAnswer[];
}

const emptyAnswer = (step: QuestionStep): QuestionAnswer => ({
  stepId: step.id,
  selected: [],
  custom: '',
});

/**
 * Fiora/Question card — one question or several in steps ("1 / 2", Back, Next / Submit).
 * Radio picks one, Checkbox picks many; "Something else…" is always there.
 * Moving between steps crossfades the content inside a frame that eases to the new height.
 */
export function QuestionCard({
  spec,
  onSubmit,
  onSkip,
  disabled,
  initialStep = 0,
  initialAnswers,
}: QuestionCardProps) {
  const { d } = useFioraMotion();
  const [stepIndex, setStepIndex] = useState(initialStep);
  const [answers, setAnswers] = useState<QuestionAnswer[]>(
    () => initialAnswers ?? spec.steps.map(emptyAnswer),
  );
  const [stepHeight, setStepHeight] = useState<number | null>(null);

  const step = spec.steps[stepIndex];
  const answer = answers[stepIndex];
  const total = spec.steps.length;
  const isLast = stepIndex === total - 1;
  const canProceed = answer.selected.length > 0 || answer.custom.trim().length > 0;
  const primaryLabel = total === 1 ? 'Continue' : isLast ? 'Submit' : 'Next';

  const update = (next: Partial<QuestionAnswer>) =>
    setAnswers((prev) => prev.map((item, i) => (i === stepIndex ? { ...item, ...next } : item)));

  const proceed = () => {
    if (!canProceed || disabled) return;
    if (isLast) onSubmit(answers);
    else setStepIndex(stepIndex + 1);
  };

  return (
    <section className={styles.card} aria-label='Question'>
      <motion.div
        className={styles.viewport}
        initial={false}
        animate={{ height: stepHeight ?? 'auto' }}
        transition={fioraTween(d('base'))}
      >
        <div className={styles.stack}>
          <AnimatePresence initial={false} mode='sync'>
            <StepContent
              key={step.id}
              step={step}
              answer={answer}
              counter={total > 1 ? `${stepIndex + 1} / ${total}` : undefined}
              onChange={update}
              onEnter={proceed}
              onHeight={setStepHeight}
              disabled={disabled}
            />
          </AnimatePresence>
        </div>
      </motion.div>
      <div className={styles.actions}>
        <FioraButton emphasis='ghost' onPress={onSkip} isDisabled={disabled}>
          Skip
        </FioraButton>
        <span className={styles.spacer} />
        <AnimatePresence initial={false}>
          {stepIndex > 0 && (
            <motion.span
              key='back'
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fioraTween(d('fast'))}
              className={styles.back}
            >
              <FioraButton
                emphasis='ghost'
                onPress={() => setStepIndex(stepIndex - 1)}
                isDisabled={disabled}
              >
                Back
              </FioraButton>
            </motion.span>
          )}
        </AnimatePresence>
        <FioraButton emphasis='primary' onPress={proceed} isDisabled={!canProceed || disabled}>
          {primaryLabel}
        </FioraButton>
      </div>
    </section>
  );
}

interface StepContentProps {
  step: QuestionStep;
  answer: QuestionAnswer;
  counter?: string;
  onChange: (next: Partial<QuestionAnswer>) => void;
  onEnter: () => void;
  onHeight: (height: number) => void;
  disabled?: boolean;
}

function StepContent({
  step,
  answer,
  counter,
  onChange,
  onEnter,
  onHeight,
  disabled,
}: StepContentProps) {
  const { reduce } = useFioraMotion();
  const isPresent = useIsPresent();
  const [ref, height] = useElementHeight<HTMLDivElement>();

  // Only the entering step drives the frame height; the leaving one just fades.
  useEffect(() => {
    if (isPresent && height !== null) onHeight(height);
  }, [isPresent, height, onHeight]);

  const questionId = `q-${step.id}`;

  return (
    <motion.div
      className={styles.step}
      {...fioraSwapMotion(reduce)}
      aria-hidden={!isPresent || undefined}
    >
      <div ref={ref} className={styles.stepInner}>
        <header className={styles.header}>
          <p id={questionId} className={styles.question}>
            {step.question}
          </p>
          {counter && <span className={styles.counter}>{counter}</span>}
        </header>
        {step.mode === 'single' ? (
          <RadioGroup
            aria-labelledby={questionId}
            className={styles.options}
            value={answer.selected[0] ?? null}
            onChange={(value) => onChange({ selected: [value], custom: '' })}
            isDisabled={disabled}
          >
            {step.options.map((option) => (
              <Radio key={option} value={option} className={styles.option}>
                <span className={styles.radio} aria-hidden='true' />
                <span className={styles.optionLabel}>{option}</span>
              </Radio>
            ))}
          </RadioGroup>
        ) : (
          <CheckboxGroup
            aria-labelledby={questionId}
            className={styles.options}
            value={answer.selected}
            onChange={(selected) => onChange({ selected })}
            isDisabled={disabled}
          >
            {step.options.map((option) => (
              <Checkbox key={option} value={option} className={styles.option}>
                <span className={styles.checkbox} aria-hidden='true'>
                  <Check size={12} strokeWidth={3} />
                </span>
                <span className={styles.optionLabel}>{option}</span>
              </Checkbox>
            ))}
          </CheckboxGroup>
        )}
        <TextField
          aria-label='Something else'
          className={styles.custom}
          value={answer.custom}
          isDisabled={disabled}
          onChange={(custom) =>
            // Typing your own answer replaces a single choice; with checkboxes it adds to them.
            onChange(step.mode === 'single' && custom ? { custom, selected: [] } : { custom })
          }
          onKeyDown={(event) => {
            if (event.key === 'Enter') onEnter();
          }}
        >
          <Input className={styles.customInput} placeholder='Something else…' />
        </TextField>
      </div>
    </motion.div>
  );
}
