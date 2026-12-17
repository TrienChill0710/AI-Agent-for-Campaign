'use client';

import { type ReactNode, useState } from 'react';
import { AssistantMessage } from '../chat/AssistantMessage';
import type { AssistantTurn, QuestionSpec } from '../engine/types';
import { AGENT_CHARACTERS, AgentAvatar } from '../parts/AgentAvatar';
import { Callout } from '../parts/Callout';
import { Composer } from '../parts/Composer';
import { ContextChip } from '../parts/ContextChip';
import { Disclosure, TraceItem } from '../parts/Disclosure';
import { FioraButton } from '../parts/FioraButton';
import { PlanList } from '../parts/PlanList';
import { QuestionCard } from '../parts/QuestionCard';
import { ResponseActions } from '../parts/ResponseActions';
import type { ImageAttachment } from '../parts/useImageAttachments';
import { UserMessage } from '../parts/UserMessage';
import styles from './FioraGallery.module.css';

const SAMPLE = '/fiora/samples/sweater-red.jpg';
const noop = () => undefined;

const FORMAT_STEP = {
  id: 'format',
  question: 'Which format should I start with?',
  mode: 'single' as const,
  options: ['Post 4:5', 'Story 9:16', 'Square 1:1', 'Banner 3:1'],
};
const FIXED_STEP = {
  id: 'fixed',
  question: 'Which elements should stay fixed across every size?',
  mode: 'multi' as const,
  options: ['Logo', 'Headline', 'Illustration', 'Date & venue'],
};
const SINGLE: QuestionSpec = { steps: [FORMAT_STEP] };
const MULTI: QuestionSpec = { steps: [FORMAT_STEP, FIXED_STEP] };

const TRACE = [
  { title: 'Read the canvas', detail: 'Headline: Inter Bold 32, −2% tracking. Body: Inter 14.' },
  {
    title: 'Check hierarchy',
    detail: 'The illustration dominates, so the headline needs contrast rather than size.',
  },
];

const LONG_TEXT =
  'Try a high-contrast serif like Fraunces or Canela, open the tracking slightly, and keep the date and venue in the current sans so the hierarchy stays clear. Also check that the illustration still leaves enough breathing room around the title on the Story format, and that the logo keeps its clear space.';

const img = (name: string, status: ImageAttachment['status'], error?: string): ImageAttachment => ({
  id: name,
  name,
  url: status === 'error' ? undefined : SAMPLE,
  status,
  error,
});

const baseTurn: AssistantTurn = {
  id: 'demo',
  role: 'assistant',
  scenarioId: 'actions',
  attempt: 1,
  phase: 'done',
  status: '',
  trace: TRACE,
  hasReasoning: true,
  startedAt: 0,
  workedMs: 6000,
  revealedBlocks: 99,
  actionsResolved: false,
};

/** /fiora-chat/components — every Fiora chat component, each state on its own. */
export function FioraGallery() {
  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Fiora · Chat components</h1>
        <p className={styles.pageLead}>
          Every component and state from the Figma frame &quot;Chat Patterns · Reply flow&quot;. All
          of them are live: hover, click, type. Try the full flow at{' '}
          <a href='/fiora-chat'>/fiora-chat</a>.
        </p>
      </header>

      <Section title='Reply flow' note='① Thinking · ② Lead answer · ③ Reasoning · ④ Result'>
        <Cell label='① Thinking'>
          <AssistantMessage
            {...replyProps}
            turn={{ ...baseTurn, phase: 'thinking', trace: [], hasReasoning: false }}
          />
        </Cell>
        <Cell label='② Lead answer + status'>
          <AssistantMessage
            {...replyProps}
            turn={{
              ...baseTurn,
              phase: 'working',
              lead: "I'll try a few serif pairings for the headline and tighten the spacing.",
              status: 'Reading the canvas…',
              trace: TRACE.slice(0, 1),
            }}
          />
        </Cell>
        <Cell label='④ Result · 1A (no "Worked for")'>
          <AssistantMessage
            {...replyProps}
            turn={{
              ...baseTurn,
              hasReasoning: false,
              trace: [],
              result: {
                text: 'Increased the headline to **48 px** and tightened the tracking to −1%.',
                responseActions: true,
              },
            }}
          />
        </Cell>
        <Cell label='④ Result · 1B + 2B (Apply)'>
          <AssistantMessage
            {...replyProps}
            turn={{
              ...baseTurn,
              result: {
                text: 'Switch the headline to a high-contrast serif and open the tracking slightly. **Weekend Club** stays playful but reads more editorial.',
                actions: [
                  { id: 'options', label: 'Show options', role: 'secondary' },
                  { id: 'apply', label: 'Apply', role: 'secondary' },
                ],
                responseActions: true,
              },
            }}
          />
        </Cell>
        <Cell label='2B · Undo'>
          <AssistantMessage
            {...replyProps}
            turn={{
              ...baseTurn,
              workedMs: 2400,
              result: {
                text: 'Background removed. The subject is now on a transparent layer above the original.',
                actions: [{ id: 'undo', label: 'Undo', role: 'secondary' }],
                responseActions: true,
              },
            }}
          />
        </Cell>
        <Cell label='2D · Plan'>
          <AssistantMessage
            {...replyProps}
            turn={{
              ...baseTurn,
              workedMs: 5000,
              result: {
                text: "Here's the plan. I'll check in before exporting anything.",
                plan: [
                  'Extract headline, illustration and palette',
                  'Lay out Story, Post and Banner formats',
                  'Adapt the type scale to each size',
                  'Export PNG @2x',
                ],
                actions: [
                  { id: 'cancel', label: 'Cancel', role: 'ghost' },
                  { id: 'start', label: 'Start', role: 'primary' },
                ],
              },
            }}
          />
        </Cell>
        <Cell label='2E · Error'>
          <AssistantMessage
            {...replyProps}
            turn={{
              ...baseTurn,
              workedMs: 3000,
              result: {
                callout: {
                  tone: 'error',
                  title: "Couldn't upscale hero-photo.png",
                  body: "The upscale service didn't respond. Nothing on the canvas changed.",
                },
                actions: [{ id: 'retry', label: 'Retry', role: 'secondary' }],
              },
            }}
          />
        </Cell>
        <Cell label='Stopped'>
          <AssistantMessage
            {...replyProps}
            turn={{ ...baseTurn, phase: 'stopped', result: undefined }}
          />
        </Cell>
      </Section>

      <Section
        title='Fiora/Disclosure'
        note='Status shimmers while working; click to open the trace.'
      >
        <Cell label='Thinking'>
          <DisclosureDemo label='Thinking' working />
        </Cell>
        <Cell label='Working'>
          <DisclosureDemo label='Checking hierarchy…' working withTrace />
        </Cell>
        <Cell label='Done · collapsed'>
          <DisclosureDemo label='Worked for 6s' withTrace />
        </Cell>
        <Cell label='Done · expanded'>
          <DisclosureDemo label='Worked for 6s' withTrace startOpen />
        </Cell>
      </Section>

      <Section
        title='Fiora/Button'
        note='No icons. Primary = decision · Secondary = next step · Ghost = skip / cancel.'
      >
        <Cell label='Roles'>
          <div className={styles.row}>
            <FioraButton emphasis='primary'>Start</FioraButton>
            <FioraButton emphasis='secondary'>Apply</FioraButton>
            <FioraButton emphasis='ghost'>Cancel</FioraButton>
          </div>
        </Cell>
        <Cell label='Disabled'>
          <div className={styles.row}>
            <FioraButton emphasis='primary' isDisabled>
              Continue
            </FioraButton>
            <FioraButton emphasis='secondary' isDisabled>
              Undo
            </FioraButton>
          </div>
        </Cell>
      </Section>

      <Section title='Fiora/Callout' note='One component, three tones. Buttons always sit outside.'>
        <Cell label='Default'>
          <Callout
            title='Delete 14 hidden layers?'
            body='They are spread across 3 artboards. You can undo this from history.'
          />
        </Cell>
        <Cell label='Warning'>
          <Callout
            tone='warning'
            title='Text will turn into outlines'
            body="Flattening converts 6 editable text layers to outlines. You won't be able to edit the text after."
          />
        </Cell>
        <Cell label='Error'>
          <Callout
            tone='error'
            title="Couldn't upscale hero-photo.png"
            body="The upscale service didn't respond. Nothing on the canvas changed."
          />
        </Cell>
      </Section>

      <Section
        title='Fiora/Question card'
        note='Radio = pick one, Checkbox = pick many. "Something else…" is always there.'
      >
        <Cell label='1 question'>
          <QuestionCard spec={SINGLE} onSubmit={noop} onSkip={noop} />
        </Cell>
        <Cell label='1 question · typed answer'>
          <QuestionCard
            spec={SINGLE}
            onSubmit={noop}
            onSkip={noop}
            initialAnswers={[
              { stepId: 'format', selected: [], custom: 'Reels 9:16 with caption safe zones' },
            ]}
          />
        </Cell>
        <Cell label='Steps · 1 / 2'>
          <QuestionCard
            spec={MULTI}
            onSubmit={noop}
            onSkip={noop}
            initialAnswers={[
              { stepId: 'format', selected: ['Story 9:16'], custom: '' },
              { stepId: 'fixed', selected: [], custom: '' },
            ]}
          />
        </Cell>
        <Cell label='Steps · 2 / 2'>
          <QuestionCard
            spec={MULTI}
            onSubmit={noop}
            onSkip={noop}
            initialStep={1}
            initialAnswers={[
              { stepId: 'format', selected: ['Story 9:16'], custom: '' },
              { stepId: 'fixed', selected: ['Logo', 'Headline', 'Date & venue'], custom: '' },
            ]}
          />
        </Cell>
      </Section>

      <Section
        title='Fiora/Context chip'
        note='× only on hover, on top of the chip end. Hover the error chip for the reason.'
      >
        <Cell label='Layer'>
          <div className={styles.row}>
            <ContextChip kind='layer' label='Hero frame' onRemove={noop} />
            <ContextChip kind='layer' label='4 layers selected' onRemove={noop} />
            <ContextChip kind='layer' label='Hero frame' onRemove={noop} forceHover />
          </div>
        </Cell>
        <Cell label='Image'>
          <div className={styles.row}>
            <ContextChip kind='image' label='sweater-red.jpg' thumbUrl={SAMPLE} onRemove={noop} />
            <ContextChip
              kind='image'
              label='sweater-red.jpg'
              thumbUrl={SAMPLE}
              onRemove={noop}
              forceHover
            />
          </div>
        </Cell>
        <Cell label='Uploading · Error'>
          <div className={styles.row}>
            <ContextChip kind='image' label='sweater-red.jpg' state='uploading' onRemove={noop} />
            <ContextChip
              kind='image'
              label='banner-final.png'
              state='error'
              errorReason='File is too large. Max 10MB.'
              onRemove={noop}
            />
          </div>
        </Cell>
      </Section>

      <Section
        title='Fiora/Composer'
        note='Type, paste or drop images, pick model and avatar. Each one is live.'
      >
        <Cell label='Empty'>
          <Composer />
        </Cell>
        <Cell label='Typing'>
          <Composer initialText='Make the headline feel more premium' />
        </Cell>
        <Cell label='Max height · scroll'>
          <Composer initialText={LONG_TEXT} />
        </Cell>
        <RunningComposer />
        <Cell label='1 layer'>
          <Composer
            initialText='Make this bolder'
            selectedLayers={[{ id: 'hero', name: 'Hero frame' }]}
            onClearLayers={noop}
          />
        </Cell>
        <Cell label='Several layers'>
          <Composer
            initialText='Align these to the left'
            selectedLayers={[
              { id: 'a', name: 'Headline' },
              { id: 'b', name: 'Logo' },
              { id: 'c', name: 'Date' },
              { id: 'd', name: 'Hero frame' },
            ]}
            onClearLayers={noop}
          />
        </Cell>
        <Cell label='Uploading (send waits)'>
          <Composer initialImages={[img('sweater-red.jpg', 'uploading')]} />
        </Cell>
        <Cell label='Attached'>
          <Composer
            initialText='Use these as references'
            initialImages={[img('sweater-red.jpg', 'ready'), img('poster-dots.png', 'ready')]}
          />
        </Cell>
        <Cell label='Upload failed'>
          <Composer
            initialText='Use these as references'
            initialImages={[
              img('banner-final.png', 'error', 'File is too large. Max 10MB.'),
              img('poster-dots.png', 'ready'),
            ]}
          />
        </Cell>
        <Cell label='Drag & drop'>
          <Composer forceDrop />
        </Cell>
      </Section>

      <Section
        title='Fiora/Agent avatar'
        note='Click the avatar in a composer to switch character.'
      >
        <Cell label='Characters'>
          <div className={styles.row}>
            {AGENT_CHARACTERS.map((character) => (
              <span key={character.id} className={styles.avatarItem}>
                <AgentAvatar character={character} />
                <span>{character.name}</span>
              </span>
            ))}
          </div>
        </Cell>
      </Section>

      <Section title='Fiora/User message' note='No edit. Hover shows Copy on the left.'>
        <Cell label='Default (hover me)'>
          <UserMessage text='Make the headline feel more premium' />
        </Cell>
        <Cell label='Hover'>
          <UserMessage text='Make the headline feel more premium' forceHover />
        </Cell>
        <Cell label='With context'>
          <UserMessage
            text='Use these as references'
            attachments={[
              { id: '1', kind: 'layer', label: '4 layers selected' },
              { id: '2', kind: 'image', label: 'sweater-red.jpg', thumbUrl: SAMPLE },
            ]}
          />
        </Cell>
      </Section>

      <Section title='Response actions · Plan item'>
        <Cell label='Response actions'>
          <FeedbackDemo />
        </Cell>
        <Cell label='Plan'>
          <PlanList
            items={[
              'Extract headline, illustration and palette',
              'Lay out Story, Post and Banner formats',
            ]}
          />
        </Cell>
      </Section>
    </div>
  );
}

const replyProps = {
  busy: false,
  onAction: noop,
  onAnswer: noop,
  onFeedback: noop,
  onRunCommand: noop,
};

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        {note && <p className={styles.sectionNote}>{note}</p>}
      </div>
      <div className={styles.grid}>{children}</div>
    </section>
  );
}

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.cell}>
      <span className={styles.cellLabel}>{label}</span>
      <div className={styles.cellBody}>{children}</div>
    </div>
  );
}

function DisclosureDemo({
  label,
  working,
  withTrace,
  startOpen,
}: {
  label: string;
  working?: boolean;
  withTrace?: boolean;
  startOpen?: boolean;
}) {
  const [open, setOpen] = useState(Boolean(startOpen));
  return (
    <Disclosure
      label={label}
      working={working}
      showChevron={label !== 'Thinking'}
      expanded={open}
      onExpandedChange={setOpen}
      canExpand={Boolean(withTrace)}
    >
      {TRACE.map((step) => (
        <TraceItem key={step.title} {...step} />
      ))}
    </Disclosure>
  );
}

function RunningComposer() {
  const [running, setRunning] = useState(true);
  return (
    <Cell label='Running (Stop ↔ Send)'>
      <Composer
        running={running}
        onStop={() => setRunning(false)}
        onSend={() => setRunning(true)}
      />
    </Cell>
  );
}

function FeedbackDemo() {
  const [feedback, setFeedback] = useState<'up' | 'down' | undefined>();
  return <ResponseActions onCopy={noop} feedback={feedback} onFeedback={setFeedback} />;
}
