'use client';

import { type ReactNode, useEffect, useState } from 'react';
import { StreamedText } from '../chat/StreamedText';
import type { QuestionSpec } from '../engine/types';
import { FormCard } from '../compose/FormCard';
import { POSTER, TOOL_SCENARIOS } from '../compose/scenariosTools';
import { Badge } from '../parts/Badge';
import { Callout } from '../parts/Callout';
import { Completion } from '../parts/Completion';
import { AlignField, ChoiceField, InputField, ToggleField } from '../parts/FieldRow';
import { NameRow } from '../parts/NameRow';
import { NameSuggestions } from '../parts/NameSuggestions';
import { ReferencePreview } from '../parts/ReferencePreview';
import { SourceOption, SourceUpload } from '../parts/SourceOption';
import { TextBlock } from '../parts/TextBlock';
import { Composer } from '../parts/Composer';
import { ContextChip } from '../parts/ContextChip';
import { Disclosure, TraceItem } from '../parts/Disclosure';
import { FioraButton } from '../parts/FioraButton';
import { FioraPresence } from '../parts/FioraPresence';
import { LayerText } from '../parts/LayerText';
import { PlanList } from '../parts/PlanList';
import { QuestionCard } from '../parts/QuestionCard';
import { ResponseActions } from '../parts/ResponseActions';
import { TimeDivider } from '../parts/TimeDivider';
import { UserMessage } from '../parts/UserMessage';
import styles from './FioraBlocks.module.css';

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

const noop = () => undefined;
const SAMPLE = '/fiora/samples/sweater-red.jpg';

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
  {
    title: 'Compare directions',
    detail: 'A serif adds polish; wider tracking keeps the brand voice.',
  },
];
const STEPS = ['Reading the canvas…', 'Checking hierarchy…', 'Comparing directions…'];

/**
 * /fiora-chat/blocks — every Fiora chat component on its own. No patterns:
 * the AI picks components and stacks them; this screen reviews each one and
 * how it appears and disappears.
 */
export function FioraBlocks() {
  // Bumping `round` remounts every block (replays entrances); `shown` drives exits.
  const [round, setRound] = useState(0);
  const [shown, setShown] = useState(true);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Fiora · Chat blocks</h1>
          <p className={styles.lead}>
            Independent components. The AI picks them and stacks them in a fixed order: Thinking →
            lead → Reasoning → Worked for + answer blocks. Each card shows its component on its own:
            Hide plays how it leaves, Show and Replay play how it appears.
          </p>
        </div>
        <div className={styles.globalControls}>
          <FioraButton emphasis='secondary' onPress={() => setShown((value) => !value)}>
            {shown ? 'Hide all' : 'Show all'}
          </FioraButton>
          <FioraButton
            emphasis='primary'
            onPress={() => {
              setShown(true);
              setRound((value) => value + 1);
            }}
          >
            Replay all
          </FioraButton>
        </div>
      </header>

      <Group
        title='1. Basic'
        note='What the AI is doing. Always in this order; steps can be skipped, never reordered.'
      >
        <Block label='Thinking' note='Shows as soon as the user sends.' round={round} shown={shown}>
          <ThinkingDemo />
        </Block>
        <Block
          label='Lead'
          note='Short first reply while the AI works. Words fade in one by one.'
          round={round}
          shown={shown}
          enter='none'
        >
          <StreamedText text="I'll try a few serif pairings for the headline and tighten the spacing." />
        </Block>
        <Block
          label='Reasoning · Running'
          note='The status swaps as each step starts.'
          round={round}
          shown={shown}
        >
          <RunningDemo />
        </Block>
        <Block label='Reasoning · Running · open' round={round} shown={shown}>
          <RunningDemo startOpen />
        </Block>
        <Block
          label='Reasoning · Done'
          note='Thinking, lead and steps fold into one line.'
          round={round}
          shown={shown}
        >
          <DoneDemo />
        </Block>
        <Block label='Reasoning · Done · open' round={round} shown={shown}>
          <DoneDemo startOpen />
        </Block>
      </Group>

      <Group
        title='2. Answer'
        note='What the AI returns. The AI stacks any of these under "Worked for"; each one enters a beat after the last.'
      >
        <Block label='Text' note='Supports bold.' round={round} shown={shown} enter='none'>
          <StreamedText text='Switch the headline to a **high-contrast serif** and open the tracking slightly.' />
        </Block>
        <Block
          label='Text + layer'
          note='Names layers inline. Pressing a chip selects that layer on the canvas.'
          round={round}
          shown={shown}
          enter='none'
        >
          <LayerText
            parts={[
              'Created',
              { layerId: 'hero', label: 'Hero poster' },
              'and',
              { layerId: 'details', label: 'Event details' },
              'on the canvas.',
            ]}
            onSelectLayer={noop}
          />
        </Block>
        <Block
          label='Actions'
          note='Next steps. Primary is the decision.'
          round={round}
          shown={shown}
        >
          <div className={styles.row}>
            <FioraButton emphasis='secondary'>Show options</FioraButton>
            <FioraButton emphasis='secondary'>Apply</FioraButton>
          </div>
        </Block>
        <Block label='Undo' round={round} shown={shown}>
          <div className={styles.row}>
            <FioraButton emphasis='secondary'>Undo</FioraButton>
          </div>
        </Block>
        <Block label='Plan' round={round} shown={shown}>
          <PlanList
            items={[
              'Extract headline, illustration and palette',
              'Lay out Story, Post and Banner formats',
              'Adapt the type scale to each size',
              'Export PNG @2x',
            ]}
          />
        </Block>
        <Block
          label='Question'
          note='Pick one. "Something else…" is always there.'
          round={round}
          shown={shown}
        >
          <QuestionCard spec={SINGLE} onSubmit={noop} onSkip={noop} />
        </Block>
        <Block label='Question · Multi-step' round={round} shown={shown}>
          <QuestionCard spec={MULTI} onSubmit={noop} onSkip={noop} />
        </Block>
        <Block
          label='Callout · Confirm'
          note='Buttons always sit outside.'
          round={round}
          shown={shown}
        >
          <Callout
            title='Delete 14 hidden layers?'
            body='They are spread across 3 artboards. You can undo this from history.'
          />
        </Block>
        <Block label='Callout · Warning' round={round} shown={shown}>
          <Callout
            tone='warning'
            title='Text will turn into outlines'
            body="Flattening converts 6 editable text layers to outlines. You won't be able to edit the text after."
          />
        </Block>
        <Block label='Callout · Error' round={round} shown={shown}>
          <Callout
            tone='error'
            title="Couldn't upscale hero-photo.png"
            body='The image is already 6000 px wide, which is the upscale limit.'
          />
        </Block>
        <Block
          label='Completion'
          note='After the work: one sentence + 2–3 next steps. No Undo.'
          round={round}
          shown={shown}
          enter='none'
        >
          <Completion
            text='I recreated 3 editable text layers and placed them to match your reference.'
            suggestions={[
              { id: 'find', label: 'Find missed text' },
              { id: 'refine', label: 'Refine typography' },
            ]}
          />
        </Block>
        <Block
          label='Completion · Recovery'
          note='A recovery button only when something needs fixing.'
          round={round}
          shown={shown}
          enter='none'
        >
          <Completion
            text="Renamed 8 of 10 layers. 2 locked layers couldn't be renamed."
            recovery={{ id: 'retry', label: 'Retry 2 layers' }}
          />
        </Block>
        <Block
          label='Response actions'
          note='Last, under a finished answer. The row fades in at once.'
          round={round}
          shown={shown}
          enter='rise'
        >
          <FeedbackDemo />
        </Block>
      </Group>

      <Group
        title='3. User message'
        note='No edit. Hover shows Copy to the left; hovering the bubble shows the time when there is no divider.'
      >
        <Block label='User message' round={round} shown={shown}>
          <UserMessage text='Make the headline feel more premium' sentAt={minutesAgo(3)} />
        </Block>
        <Block label='With context' round={round} shown={shown}>
          <UserMessage
            text='Use this as the hero'
            attachments={[
              { id: 'l', kind: 'layer', label: 'Headline' },
              { id: 'i', kind: 'image', label: 'sweater-red.jpg', thumbUrl: SAMPLE },
            ]}
          />
        </Block>
        <Block
          label='With time divider'
          note='First message, first of a new day, or 30+ min after the last answer.'
          round={round}
          shown={shown}
        >
          <UserMessage text='alo' sentAt={minutesAgo(0)} divider />
        </Block>
        <Block
          label='Time divider · formats'
          note='12h or 24h follows the locale.'
          round={round}
          shown={shown}
        >
          <div className={styles.dividers}>
            <TimeDivider at={minutesAgo(5)} />
            <TimeDivider at={daysAgo(1)} />
            <TimeDivider at={daysAgo(3)} />
            <TimeDivider at={daysAgo(20)} />
            <TimeDivider at={daysAgo(400)} />
          </div>
        </Block>
      </Group>

      <Group
        title='4. Setup text & Rename'
        note='Question card with an Options slot (gap 8), and the controls that go in it.'
      >
        <Block label='Question card · Source options' round={round} shown={shown}>
          <FormDemo id='text-no-ref' />
        </Block>
        <Block
          label='Question card · Pick a text block'
          note='Hover an option to highlight its region.'
          round={round}
          shown={shown}
        >
          <FormDemo id='text-pick-block' />
        </Block>
        <Block
          label='Question card · Review text'
          note='Text blocks scroll sideways.'
          round={round}
          shown={shown}
          wide
        >
          <FormDemo id='text-review' />
        </Block>
        <Block
          label='Question card · Rename scope'
          note='Count follows the Layer panel selection.'
          round={round}
          shown={shown}
        >
          <FormDemo id='rename-scope' />
        </Block>
        <Block label='Question card · Naming style' round={round} shown={shown}>
          <FormDemo id='rename-style' />
        </Block>
        <Block
          label='Question card · Custom style'
          note='Preview updates as you type.'
          round={round}
          shown={shown}
        >
          <FormDemo id='rename-custom' />
        </Block>
        <Block
          label='Question card · Review names'
          note='Duplicate warns, never blocks.'
          round={round}
          shown={shown}
        >
          <FormDemo id='rename-preview' />
        </Block>
        <Block label='Badge' round={round} shown={shown}>
          <div className={styles.row}>
            <Badge>96%</Badge>
            <Badge tone='warning'>Needs review</Badge>
            <Badge>Font match</Badge>
            <Badge tone='warning'>Duplicate</Badge>
            <Badge tone='danger'>Locked</Badge>
          </div>
        </Block>
        <Block label='Source option' round={round} shown={shown}>
          <div className={styles.stack8}>
            <SourceOption
              group='demo-source'
              name='poster-ref.png'
              meta='On canvas · Layout #1'
              thumbUrl={POSTER}
            />
            <SourceOption
              group='demo-source'
              name='poster-ref.png'
              meta='On canvas · Layout #1'
              thumbUrl={POSTER}
              selected
            />
            <SourceOption
              group='demo-source'
              name='poster-ref.png'
              meta='No text found in this image'
              thumbUrl={POSTER}
              disabled
            />
            <SourceUpload />
          </div>
        </Block>
        <Block label='Field row' round={round} shown={shown}>
          <FieldRowDemo />
        </Block>
        <Block label='Name row' note='Editable · Read-only' round={round} shown={shown}>
          <div>
            <NameRow oldName='Image 1' newName='Image - Cat Portrait' onChange={noop} />
            <NameRow oldName='Image 2' newName='Image - Cat Portrait' onChange={noop} duplicate />
            <NameRow oldName='Image 1' newName='Image - Cat Portrait' />
          </div>
        </Block>
        <Block
          label='Reference preview'
          note='Default · Highlight one · Highlight all'
          round={round}
          shown={shown}
          wide
        >
          <div className={styles.previews}>
            <ReferencePreview src={POSTER} />
            <ReferencePreview src={POSTER} regions={REGIONS} mode='one' />
            <ReferencePreview src={POSTER} regions={REGIONS} mode='all' />
          </div>
        </Block>
        <Block label='Text block' note='Checkbox · Radio' round={round} shown={shown} wide>
          <TextBlockDemo />
        </Block>
        <Block
          label='Name suggestions'
          note='Popover under the rename field in the Layer panel.'
          round={round}
          shown={shown}
        >
          <NameSuggestions
            names={['Image - Cat Portrait', 'Image - Personalized Cat', 'Image - Pet Portrait']}
            active={0}
            onPick={noop}
            onGenerateMore={noop}
          />
        </Block>
        <Block label='Button · Disabled' round={round} shown={shown}>
          <div className={styles.row}>
            <FioraButton emphasis='primary' isDisabled>
              Rename layers
            </FioraButton>
            <FioraButton emphasis='secondary' isDisabled>
              Refine typography
            </FioraButton>
          </div>
        </Block>
      </Group>

      <Group
        title='5. Composer'
        note='Grows with the text like Sidekick; Send becomes Stop while the AI runs.'
      >
        <Block label='Composer' round={round} shown={shown} wide>
          <Composer />
        </Block>
        <Block label='Context chip' note='× shows on hover.' round={round} shown={shown}>
          <div className={styles.row}>
            <ContextChip kind='layer' label='Headline' onRemove={noop} />
            <ContextChip kind='image' label='sweater-red.jpg' thumbUrl={SAMPLE} onRemove={noop} />
          </div>
        </Block>
      </Group>
    </div>
  );
}

function Group({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className={styles.group}>
      <div className={styles.groupHeader}>
        <h2 className={styles.groupTitle}>{title}</h2>
        <p className={styles.groupNote}>{note}</p>
      </div>
      <div className={styles.grid}>{children}</div>
    </section>
  );
}

/** One component on its own card, with its own Hide / Show and Replay. */
function Block({
  label,
  note,
  round,
  shown,
  enter = 'fade',
  wide,
  children,
}: {
  label: string;
  note?: string;
  round: number;
  shown: boolean;
  enter?: 'fade' | 'rise' | 'none';
  wide?: boolean;
  children: ReactNode;
}) {
  const [localRound, setLocalRound] = useState(0);
  const [visible, setVisible] = useState(true);
  // The page-wide buttons override this card's own state.
  useEffect(() => setVisible(shown), [shown]);
  return (
    <div className={[styles.card, wide && styles.wide].filter(Boolean).join(' ')}>
      <div className={styles.cardHeader}>
        <div className={styles.cardText}>
          <span className={styles.cardLabel}>{label}</span>
          {note && <span className={styles.cardNote}>{note}</span>}
        </div>
        <div className={styles.cardControls}>
          <button
            type='button'
            className={styles.control}
            onClick={() => setVisible((value) => !value)}
          >
            {visible ? 'Hide' : 'Show'}
          </button>
          <button
            type='button'
            className={styles.control}
            onClick={() => {
              setVisible(true);
              setLocalRound((value) => value + 1);
            }}
          >
            Replay
          </button>
        </div>
      </div>
      <div className={styles.stage}>
        <FioraPresence key={`${round}-${localRound}`} show={visible} enter={enter}>
          {children}
        </FioraPresence>
      </div>
    </div>
  );
}

function ThinkingDemo() {
  return (
    <Disclosure
      label='Thinking'
      working
      showChevron={false}
      canExpand={false}
      expanded={false}
      onExpandedChange={noop}
    />
  );
}

/** Steps advance on their own, so the status swap can be reviewed. */
function RunningDemo({ startOpen = false }: { startOpen?: boolean }) {
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(startOpen);
  useEffect(() => {
    const timer = window.setInterval(() => setStep((value) => (value + 1) % STEPS.length), 1600);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <Disclosure label={STEPS[step]} working expanded={open} onExpandedChange={setOpen}>
      {TRACE.slice(0, step + 1).map((item) => (
        <TraceItem key={item.title} {...item} />
      ))}
    </Disclosure>
  );
}

function DoneDemo({ startOpen = false }: { startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <Disclosure label='Worked for 6s' expanded={open} onExpandedChange={setOpen}>
      {TRACE.map((item) => (
        <TraceItem key={item.title} {...item} />
      ))}
    </Disclosure>
  );
}

function FeedbackDemo() {
  const [feedback, setFeedback] = useState<'up' | 'down'>();
  return (
    <ResponseActions onCopy={noop} feedback={feedback} onFeedback={setFeedback} onRetry={noop} />
  );
}

const REGIONS = [
  { x: 17, y: 34, width: 66, height: 15 },
  { x: 26, y: 51, width: 48, height: 8 },
  { x: 24, y: 62, width: 52, height: 8 },
];

/** The form a tool scenario answers with, drawn on its own. */
function FormDemo({ id }: { id: string }) {
  const scenario = TOOL_SCENARIOS.find((item) => item.id === id);
  for (const { event } of scenario?.events ?? []) {
    if (event.type !== 'answer') continue;
    const block = event.blocks.find((item) => item.type === 'form');
    if (block?.type === 'form')
      return <FormCard question={block.question} form={block.form} onSubmit={noop} />;
  }
  return null;
}

function FieldRowDemo() {
  const [prefix, setPrefix] = useState('IMG');
  const [separator, setSeparator] = useState('Underscore _');
  const [align, setAlign] = useState<'left' | 'center' | 'right'>('left');
  const [numbering, setNumbering] = useState(true);
  return (
    <div className={styles.stack8}>
      <InputField label='Prefix' value={prefix} onChange={setPrefix} />
      <ChoiceField
        label='Separator'
        value={separator}
        options={['Underscore _', 'Hyphen -', 'Space', 'Dot .']}
        onChange={setSeparator}
      />
      <AlignField label='Alignment' value={align} onChange={setAlign} />
      <ToggleField label='Sequential numbering' checked={numbering} onChange={setNumbering} />
    </div>
  );
}

function TextBlockDemo() {
  const [one, setOne] = useState({
    text: 'Weekend Club',
    font: 'Fraunces Semibold',
    size: 48,
    align: 'left' as const,
  });
  const fonts = ['Fraunces Semibold', 'Inter Medium', 'Inter Regular'];
  return (
    <div className={styles.row}>
      <TextBlock
        control='checkbox'
        title='Text 1'
        meta='Headline'
        badge={{ tone: 'neutral', label: '96%' }}
        selected
        value={one}
        onChange={(value) => setOne({ ...value, align: 'left' })}
        fonts={fonts}
      />
      <TextBlock
        control='checkbox'
        title='Text 3'
        meta='Date line'
        badge={{ tone: 'warning', label: 'Needs review' }}
        selected={false}
        value={{
          text: 'JUL 12 – 14 · RIVERS1DE PARK',
          font: 'Inter Regular',
          size: 10,
          align: 'left',
        }}
        fonts={fonts}
      />
      <TextBlock
        control='radio'
        group='demo-radio'
        title='Text 1'
        meta='Headline'
        selected
        value={one}
        fonts={fonts}
      />
    </div>
  );
}
