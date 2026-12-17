import type { TurnResult } from './types';

/**
 * Mock scenarios for the /test chat. Each one is a canned reply that plays with
 * real-feeling timing: Thinking 1–2 s, then (for 1B) a lead answer plus 2–3
 * reasoning statuses, then the result streams in.
 */

export interface ReasoningStep {
  /** Status line while the step runs, e.g. "Reading the canvas…" */
  status: string;
  /** Trace item once the step is done */
  title: string;
  detail: string;
}

export interface ScenarioContext {
  attempt: number;
  /** Free text handed to a follow-up, e.g. the answer to a Question card. */
  input?: string;
  /** Names of the layers selected on the canvas when the reply started. */
  selection?: string[];
  /** The user changed a pending request with this text; the reply is the revised request. */
  revisedFor?: string;
}

export interface Scenario {
  id: string;
  /** Lead answer ("I'll …"). Present only when the scenario reasons (1B). */
  lead?: string;
  steps?: ReasoningStep[];
  /** Per-step duration range in ms. */
  stepMs?: readonly [number, number];
  result: (ctx: ScenarioContext) => TurnResult;
  /** Action id → scenario that continues the chat. `retry` re-runs the turn in place. */
  followUps?: Record<string, string>;
}

const READ_CANVAS: ReasoningStep = {
  status: 'Reading the canvas…',
  title: 'Read the canvas',
  detail: 'Headline: Inter Bold 32, −2% tracking. Body: Inter 14.',
};

const CHECK_HIERARCHY: ReasoningStep = {
  status: 'Checking hierarchy…',
  title: 'Check hierarchy',
  detail: 'The illustration dominates, so the headline needs contrast rather than size.',
};

const COMPARE: ReasoningStep = {
  status: 'Comparing directions…',
  title: 'Compare directions',
  detail: 'A serif adds polish; wider tracking keeps the brand voice.',
};

const UNDO: { id: string; label: string; role: 'secondary' } = {
  id: 'undo',
  label: 'Undo',
  role: 'secondary',
};

const SCENARIO_LIST: Scenario[] = [
  {
    id: 'help',
    result: () => ({
      text: 'Test mode. Pick a command to see how Fiora answers in each case.',
      commands: true,
    }),
  },
  {
    id: 'unknown',
    result: () => ({
      text: "I'm running in test mode, so I can't edit the canvas yet. Type **/test** to see the commands.",
      responseActions: true,
    }),
  },
  // ── 1A · Answer right away ───────────────────────────────────────────
  {
    id: 'quick',
    result: () => ({
      text: 'Increased the headline to **48 px** and tightened the tracking to −1%.',
      responseActions: true,
    }),
  },
  // ── 1B · Needs reasoning ─────────────────────────────────────────────
  {
    id: 'reason',
    lead: "I'll try a few serif pairings for the headline and tighten the spacing.",
    steps: [READ_CANVAS, CHECK_HIERARCHY, COMPARE],
    result: () => ({
      text: 'Recommendation: **Fraunces Semibold, 40 px, +1% tracking.**',
      responseActions: true,
    }),
  },
  // ── 2B · Done, with a next step ──────────────────────────────────────
  {
    id: 'actions',
    lead: "I'll look at the headline next to the illustration and suggest a direction.",
    steps: [READ_CANVAS, CHECK_HIERARCHY],
    result: () => ({
      text: 'Switch the headline to a high-contrast serif and open the tracking slightly. **Weekend Club** stays playful but reads more editorial.',
      actions: [
        { id: 'options', label: 'Show options', role: 'secondary' },
        { id: 'apply', label: 'Apply', role: 'secondary' },
      ],
      responseActions: true,
    }),
    followUps: { apply: 'applied', options: 'options' },
  },
  {
    id: 'applied',
    result: () => ({
      text: 'Applied. The headline now uses **Fraunces Semibold, 40 px**.',
      actions: [UNDO],
      responseActions: true,
    }),
    followUps: { undo: 'reverted' },
  },
  {
    id: 'options',
    result: () => ({
      text: 'Three directions: **Fraunces** for an editorial feel, **Canela** for something softer, or keep **Inter** and go heavier at 56 px.',
      responseActions: true,
    }),
  },
  {
    id: 'undo',
    lead: "I'll separate the subject from the background on the hero photo.",
    steps: [
      {
        status: 'Finding the subject…',
        title: 'Find the subject',
        detail: 'One person, centered, soft edges around the hair.',
      },
      {
        status: 'Removing background…',
        title: 'Remove background',
        detail: 'Kept the original photo hidden underneath.',
      },
    ],
    result: () => ({
      text: 'Background removed. The subject is now on a transparent layer above the original.',
      actions: [UNDO],
      responseActions: true,
    }),
    followUps: { undo: 'reverted' },
  },
  {
    id: 'reverted',
    result: () => ({
      text: 'Reverted. The canvas is back to how it was.',
      responseActions: true,
    }),
  },
  // ── 2C · Missing information ─────────────────────────────────────────
  {
    id: 'ask',
    lead: "I'll check which sizes the poster can adapt to.",
    steps: [READ_CANVAS, { ...CHECK_HIERARCHY, detail: 'Portrait layout, 1080 × 1350.' }],
    stepMs: [700, 1000],
    result: () => ({
      question: {
        steps: [
          {
            id: 'format',
            question: 'Which format should I start with?',
            mode: 'single',
            options: ['Post 4:5', 'Story 9:16', 'Square 1:1', 'Banner 3:1'],
          },
        ],
      },
    }),
    followUps: { answer: 'resized', skip: 'resized' },
  },
  {
    id: 'ask-multi',
    lead: "I'll check which sizes the poster can adapt to.",
    steps: [READ_CANVAS, { ...CHECK_HIERARCHY, detail: 'Portrait layout, 1080 × 1350.' }],
    stepMs: [700, 1000],
    result: () => ({
      question: {
        steps: [
          {
            id: 'format',
            question: 'Which format should I start with?',
            mode: 'single',
            options: ['Post 4:5', 'Story 9:16', 'Square 1:1', 'Banner 3:1'],
          },
          {
            id: 'fixed',
            question: 'Which elements should stay fixed across every size?',
            mode: 'multi',
            options: ['Logo', 'Headline', 'Illustration', 'Date & venue'],
          },
        ],
      },
    }),
    followUps: { answer: 'resized', skip: 'resized' },
  },
  {
    id: 'resized',
    lead: "I'll resize the poster and keep what you picked in place.",
    steps: [
      {
        status: 'Resizing artboard…',
        title: 'Resize artboard',
        detail: 'Kept the safe zones for captions and buttons.',
      },
      {
        status: 'Reflowing layers…',
        title: 'Reflow layers',
        detail: 'Moved the headline up to clear the safe zone.',
      },
    ],
    result: ({ input }) => ({
      text: input
        ? `Done with **${input}**. The headline moved up to clear the safe zone.`
        : 'Resized to **Story 9:16** (my default). The headline moved up to clear the safe zone.',
      actions: [UNDO],
      responseActions: true,
    }),
    followUps: { undo: 'reverted' },
  },
  // ── 2D · Large or hard to undo ───────────────────────────────────────
  {
    id: 'plan',
    lead: "I'll break the poster into parts and plan the social sizes.",
    steps: [
      READ_CANVAS,
      {
        status: 'Planning formats…',
        title: 'Plan formats',
        detail: 'Story, Post and Banner cover the main placements.',
      },
    ],
    result: () => ({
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
      decision: { kind: 'confirmation', confirmId: 'start', declineId: 'cancel' },
    }),
    followUps: { start: 'plan-run', cancel: 'plan-cancel' },
  },
  {
    id: 'plan-run',
    lead: "I'll build the social kit step by step.",
    steps: [
      {
        status: 'Extracting elements…',
        title: 'Extract elements',
        detail: 'Headline, illustration and a 5-color palette.',
      },
      {
        status: 'Laying out formats…',
        title: 'Lay out formats',
        detail: 'Story 1080 × 1920, Post 1080 × 1350, Banner 1500 × 500.',
      },
      {
        status: 'Adapting type scale…',
        title: 'Adapt type scale',
        detail: 'Headline 72 / 56 / 40 px across the three sizes.',
      },
    ],
    result: () => ({
      text: 'Social kit ready: **Story, Post and Banner** are on new artboards. Nothing is exported yet.',
      actions: [UNDO],
      responseActions: true,
    }),
    followUps: { undo: 'reverted' },
  },
  {
    id: 'plan-cancel',
    result: () => ({
      text: "Okay, I won't start. The poster is unchanged.",
      responseActions: true,
    }),
  },
  {
    id: 'confirm',
    lead: "I'll find every hidden layer before deleting anything.",
    steps: [
      {
        status: 'Scanning layers…',
        title: 'Scan layers',
        detail: '14 hidden layers on 3 artboards.',
      },
      {
        status: 'Checking references…',
        title: 'Check references',
        detail: 'None of them are used by masks or components.',
      },
    ],
    result: () => ({
      callout: {
        tone: 'default',
        title: 'Delete 14 hidden layers?',
        body: 'They are spread across 3 artboards. You can undo this from history.',
      },
      actions: [
        { id: 'cancel', label: 'Cancel', role: 'ghost' },
        { id: 'delete', label: 'Delete', role: 'primary' },
      ],
      decision: { kind: 'confirmation', confirmId: 'delete', declineId: 'cancel' },
    }),
    followUps: { delete: 'deleted', cancel: 'kept-layers' },
  },
  {
    id: 'deleted',
    result: () => ({
      text: 'Deleted **14 hidden layers**.',
      actions: [UNDO],
      responseActions: true,
    }),
    followUps: { undo: 'reverted' },
  },
  {
    id: 'kept-layers',
    result: () => ({ text: 'Kept all hidden layers.', responseActions: true }),
  },
  {
    id: 'warning',
    lead: "I'll check what flattening changes in the logo group.",
    steps: [
      {
        status: 'Reading the logo group…',
        title: 'Read the logo group',
        detail: '9 layers, 6 of them live text.',
      },
      {
        status: 'Checking side effects…',
        title: 'Check side effects',
        detail: 'Flattening converts live text into outlines.',
      },
    ],
    result: () => ({
      callout: {
        tone: 'warning',
        title: 'Text will turn into outlines',
        body: "Flattening converts 6 editable text layers to outlines. You won't be able to edit the text after.",
      },
      actions: [
        { id: 'keep', label: 'Keep editable', role: 'ghost' },
        { id: 'flatten', label: 'Flatten', role: 'primary' },
      ],
      decision: { kind: 'warning', confirmId: 'flatten', declineId: 'keep' },
    }),
    followUps: { flatten: 'flattened', keep: 'kept-editable' },
  },
  {
    id: 'flattened',
    result: () => ({
      text: 'Flattened the logo group. **6 text layers** are now outlines.',
      actions: [UNDO],
      responseActions: true,
    }),
    followUps: { undo: 'reverted' },
  },
  {
    id: 'kept-editable',
    result: () => ({ text: 'Kept the logo group editable.', responseActions: true }),
  },
  // ── Canvas-dependent request (revalidated before it runs) ───────────
  {
    id: 'stale',
    lead: "I'll check the layers you selected before removing them.",
    steps: [
      {
        status: 'Reading the selection…',
        title: 'Read the selection',
        detail: 'Checked that nothing else links to these layers.',
      },
    ],
    stepMs: [700, 1000],
    result: ({ selection = [] }) =>
      selection.length === 0
        ? {
            text: 'Select one or more layers on the canvas first, then run **/test stale** again.',
            responseActions: true,
          }
        : {
            callout: {
              tone: 'default',
              title: `Delete ${selection.length === 1 ? selection[0] : `${selection.length} selected layers`}?`,
              body: `${selection.join(', ')}. Change the selection before pressing Delete to see the request expire.`,
            },
            actions: [
              { id: 'cancel', label: 'Cancel', role: 'ghost' },
              { id: 'delete', label: 'Delete', role: 'primary' },
            ],
            decision: {
              kind: 'confirmation',
              confirmId: 'delete',
              declineId: 'cancel',
              dependsOnCanvas: true,
            },
          },
    followUps: { delete: 'stale-deleted', cancel: 'kept-layers' },
  },
  {
    id: 'stale-deleted',
    result: () => ({
      text: 'Deleted the selected layers.',
      actions: [UNDO],
      responseActions: true,
    }),
    followUps: { undo: 'reverted' },
  },
  {
    id: 'expired-note',
    result: () => ({
      text: "The selection changed after I asked, so I didn't delete anything. Run the request again if you still want it.",
      responseActions: true,
    }),
  },
  // ── Replies about a pending request ─────────────────────────────────
  {
    id: 'clarify',
    result: ({ input }) => ({
      text:
        input === 'question'
          ? 'Any option works, I can adapt the rest later. The question above is still open.'
          : 'Nothing changes until you decide, and you can undo it from history after. The request above is still open.',
      responseActions: true,
    }),
  },
  {
    id: 'declined-note',
    result: () => ({ text: "Okay, I'll leave it as it is.", responseActions: true }),
  },
  {
    id: 'needs-button',
    result: ({ input }) => ({
      text: input
        ? `I won't act on a typed reply here. Press **${input}** above if you want to go ahead.`
        : "I won't act on a typed reply here. Pick an option above if you want to go ahead.",
      responseActions: true,
    }),
  },
  // ── 2E · Not done ────────────────────────────────────────────────────
  {
    id: 'error',
    lead: "I'll upscale the hero photo to 4×.",
    steps: [
      {
        status: 'Preparing the image…',
        title: 'Prepare the image',
        detail: 'hero-photo.png, 1500 × 1000.',
      },
      {
        status: 'Upscaling…',
        title: 'Upscale',
        detail: 'Sent to the upscale service.',
      },
    ],
    result: ({ attempt }) =>
      attempt <= 1
        ? {
            callout: {
              tone: 'error',
              title: "Couldn't upscale hero-photo.png",
              body: "The upscale service didn't respond. Nothing on the canvas changed.",
            },
            actions: [{ id: 'retry', label: 'Retry', role: 'secondary' }],
          }
        : {
            text: 'Upscaled **hero-photo.png** to 4× (6000 × 4000).',
            actions: [UNDO],
            responseActions: true,
          },
    followUps: { undo: 'reverted' },
  },
  // ── Long run, for Stop ───────────────────────────────────────────────
  {
    id: 'long',
    lead: "I'll rebuild the whole layout for print. This takes a while.",
    stepMs: [2200, 2800],
    steps: [
      READ_CANVAS,
      CHECK_HIERARCHY,
      { status: 'Measuring bleed…', title: 'Measure bleed', detail: '3 mm on every side.' },
      { status: 'Converting colors…', title: 'Convert colors', detail: 'RGB → CMYK, FOGRA39.' },
      { status: 'Rebuilding grid…', title: 'Rebuild grid', detail: '12 columns, 5 mm gutter.' },
      { status: 'Reflowing text…', title: 'Reflow text', detail: 'Kept every line break.' },
      { status: 'Checking contrast…', title: 'Check contrast', detail: 'All text passes 4.5:1.' },
      {
        status: 'Packaging files…',
        title: 'Package files',
        detail: 'PDF/X-4 with fonts embedded.',
      },
    ],
    result: () => ({
      text: 'Print layout ready: **A3, 3 mm bleed, CMYK**.',
      actions: [UNDO],
      responseActions: true,
    }),
    followUps: { undo: 'reverted' },
  },
];

export const SCENARIOS: Record<string, Scenario> = Object.fromEntries(
  SCENARIO_LIST.map((scenario) => [scenario.id, scenario]),
);

export interface TestCommand {
  name: string;
  scenarioId: string;
  pattern: string;
  check: string;
}

/** Shown by `/test`. "Đúng khi…" is the pass condition for each command. */
export const TEST_COMMANDS: TestCommand[] = [
  {
    name: 'quick',
    scenarioId: 'quick',
    pattern: '1A',
    check: 'Thinking → kết quả; không có lead answer, không có "Worked for Xs".',
  },
  {
    name: 'reason',
    scenarioId: 'reason',
    pattern: '1B',
    check:
      'Thinking → lead answer → status đổi ≥2 lần → kết quả; lead answer ẩn đi, còn "Worked for Xs" bấm mở lại được trace.',
  },
  {
    name: 'actions',
    scenarioId: 'actions',
    pattern: '2B',
    check: 'Text + nút Secondary (Apply), không có Undo; bấm thì chat tiếp tục.',
  },
  { name: 'undo', scenarioId: 'undo', pattern: '2B', check: 'Text + Undo, không có Apply.' },
  {
    name: 'ask',
    scenarioId: 'ask',
    pattern: '2C',
    check:
      'Question card 1 câu, có "Something else…"; chọn xong card biến mất, câu trả lời hiện như tin nhắn user.',
  },
  {
    name: 'ask-multi',
    scenarioId: 'ask-multi',
    pattern: '2C',
    check: 'Có "1 / 2", Back / Next / Submit chạy đúng; chuyển bước không giật khung.',
  },
  {
    name: 'plan',
    scenarioId: 'plan',
    pattern: '2D',
    check:
      'Plan + Start / Cancel. Sau đó thử gõ: "why?" (vẫn chờ), "yes" (không tự chạy), "instead only Story" (yêu cầu cũ bị thay), "no" (Declined), hoặc /test quick (Dismissed).',
  },
  {
    name: 'confirm',
    scenarioId: 'confirm',
    pattern: '2D',
    check: 'Callout default, nút nằm ngoài callout.',
  },
  {
    name: 'warning',
    scenarioId: 'warning',
    pattern: '2D',
    check: 'Callout vàng có icon, nút nằm ngoài.',
  },
  {
    name: 'stale',
    scenarioId: 'stale',
    pattern: '2D',
    check: 'Chọn layer trước. Đổi selection rồi bấm Delete: yêu cầu thành Expired, không xoá gì.',
  },
  {
    name: 'error',
    scenarioId: 'error',
    pattern: '2E',
    check: 'Callout đỏ + Retry; bấm Retry thì chạy lại.',
  },
  {
    name: 'long',
    scenarioId: 'long',
    pattern: 'Stop',
    check: 'Reasoning chạy lâu, bấm Stop ở composer thì dừng ngay, nút về Send.',
  },
];

/** Maps what the user typed to a scenario. `/test` alone (or an unknown name) shows the list. */
export function resolveCommand(input: string): string {
  const trimmed = input.trim();
  const match = /^\/test(?:\s+(\S+))?\s*$/i.exec(trimmed);
  if (!match) return 'unknown';
  const name = match[1]?.toLowerCase();
  if (!name) return 'help';
  return TEST_COMMANDS.find((command) => command.name === name)?.scenarioId ?? 'help';
}
