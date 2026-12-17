import type { SentAttachment } from '../engine/types';
import type { AgentAnswerBlock, AgentEvent } from './agent';
import { type ScenarioCanvas, TOOL_SCENARIOS } from './scenariosTools';

/**
 * A scripted agent: the events it sends and when (ms after the user sends).
 * It stands in for the real agent; the orchestrator does the rest.
 */
export interface Scenario {
  id: string;
  title: string;
  user: string;
  events: { at: number; event: AgentEvent }[];
  /** Button action (or 'answer' for a Question) → scenario to run next. */
  next?: Record<string, string>;
  /** Canvas context sent with the message, as chips (the selected image, layers…). */
  attach?: SentAttachment[];
  /** Reached only through a button; left out of the /test list. */
  hidden?: boolean;
  /** Canvas feedback a host can show (scan the source, add text layers). */
  canvas?: ScenarioCanvas;
  /** Insert a finished turn from earlier first (simulates the user being away). */
  earlier?: { user: string; reply: string; userMinutesAgo: number; doneMinutesAgo: number };
}

const STEPS = [
  {
    status: 'Reading the canvas…',
    title: 'Read the canvas',
    detail: 'Headline: Inter Bold 32, −2% tracking. Body: Inter 14.',
  },
  {
    status: 'Checking hierarchy…',
    title: 'Check hierarchy',
    detail: 'The illustration dominates, so the headline needs contrast rather than size.',
  },
  {
    status: 'Comparing directions…',
    title: 'Compare directions',
    detail: 'A serif adds polish; wider tracking keeps the brand voice.',
  },
];

/** Flow B, standard reasoning: lead 1.0s, steps 1.6 / 2.6 / 3.6s, answer 4.6s. */
function standard(lead: string, blocks: AgentAnswerBlock[]): Scenario['events'] {
  return [
    { at: 1000, event: { type: 'lead', text: lead } },
    ...STEPS.map((step, index) => ({
      at: 1600 + index * 1000,
      event: { type: 'step' as const, ...step },
    })),
    { at: 4600, event: { type: 'answer', blocks } },
  ];
}

/** Flow A: the answer at 1.2s. */
function quick(blocks: AgentAnswerBlock[]): Scenario['events'] {
  return [{ at: 1200, event: { type: 'answer', blocks } }];
}

const FORMATS = ['Post 4:5', 'Story 9:16', 'Square 1:1', 'Banner 3:1'];

export const SCENARIOS: Scenario[] = [
  {
    id: 'quick',
    title: 'Trả lời ngay',
    user: 'What font is the headline?',
    events: quick([{ type: 'text', text: 'The headline is **Inter Bold 32** with −2% tracking.' }]),
  },
  {
    id: 'reason',
    title: 'Có reasoning',
    user: 'Make the headline feel more premium',
    events: standard("I'll try a few serif pairings for the headline and tighten the spacing.", [
      {
        type: 'text',
        text: 'Switch the headline to a high-contrast serif and open the tracking slightly. Weekend Club stays playful but reads more editorial.',
      },
    ]),
  },
  {
    id: 'long',
    title: 'Chạy lâu, để test Stop',
    user: 'Start',
    events: [
      {
        at: 1000,
        event: { type: 'lead', text: 'Working through the plan, one format at a time.' },
      },
      ...[
        'Extracting palette…',
        'Laying out Story 9:16…',
        'Laying out Post 4:5…',
        'Laying out Banner 3:1…',
        'Adapting type scale…',
        'Exporting PNG @2x…',
      ].map((status, index) => ({
        at: 1600 + index * 3200,
        event: { type: 'step' as const, status, title: status.replace('…', '') },
      })),
      {
        at: 21000,
        event: {
          type: 'answer',
          blocks: [
            {
              type: 'text',
              text: 'Your social kit is ready: 3 formats exported to **Exports/Weekend Club**.',
            },
          ],
        },
      },
    ],
  },
  {
    id: 'actions',
    title: 'Text + actions',
    user: 'Suggest a better headline style',
    events: standard("I'll look at the headline against the illustration.", [
      {
        type: 'text',
        text: 'Switch the headline to a high-contrast serif and open the tracking slightly.',
      },
      {
        type: 'actions',
        buttons: [
          { label: 'Show options', role: 'secondary', action: 'show-options' },
          { label: 'Apply', role: 'secondary', action: 'apply' },
        ],
      },
    ]),
    next: { 'show-options': 'ask', apply: 'undo' },
  },
  {
    id: 'undo',
    title: 'Text + undo',
    user: 'Apply',
    events: standard('Applying the new headline style.', [
      {
        type: 'text',
        text: 'Done. The headline is now **Fraunces Semibold 40** with +1% tracking.',
      },
      { type: 'actions', buttons: [{ label: 'Undo', role: 'secondary', action: 'undo' }] },
    ]),
  },
  {
    id: 'layer',
    title: 'Text + layer',
    user: 'Create a poster for the weekend event',
    events: standard("I'll set up the poster with a headline, illustration and event details.", [
      {
        type: 'textLayer',
        parts: [
          'Created',
          { layer: 'Hero poster', id: 'Hero poster' },
          'and',
          { layer: 'Event details', id: 'Event details' },
          'on the canvas.',
        ],
      },
      {
        type: 'text',
        text: 'Serif headline on top, illustration centered, details anchored bottom-left.',
      },
    ]),
  },
  {
    id: 'ask',
    title: 'Question 1 bước',
    user: 'Make a social kit from this poster',
    events: quick([
      {
        type: 'question',
        question: 'Which format should I start with?',
        control: 'radio',
        options: FORMATS,
      },
    ]),
    next: { answer: 'plan' },
  },
  {
    id: 'ask-multi',
    title: 'Question nhiều bước',
    user: 'Prepare this for print and social',
    events: quick([
      {
        type: 'question',
        question: 'Which format should I start with?',
        control: 'radio',
        options: FORMATS,
        more: [
          {
            question: 'Which elements should stay fixed?',
            control: 'checkbox',
            options: ['Headline', 'Illustration', 'Logo', 'Date & venue'],
          },
        ],
      },
    ]),
    next: { answer: 'plan' },
  },
  {
    id: 'plan',
    title: 'Plan',
    user: 'Story 9:16',
    events: standard("I'll map out the formats before touching the canvas.", [
      {
        type: 'plan',
        intro: "Here's the plan. I'll check in before exporting anything.",
        items: [
          'Extract headline, illustration and palette',
          'Lay out Story, Post and Banner formats',
          'Adapt the type scale to each size',
          'Export PNG @2x',
        ],
        buttons: [
          { label: 'Start', role: 'primary', action: 'start' },
          { label: 'Edit plan', role: 'secondary', action: 'edit-plan' },
        ],
      },
    ]),
    next: { start: 'long' },
  },
  {
    id: 'confirm',
    title: 'Confirm',
    user: 'Clean up hidden layers',
    events: standard("I'll find hidden layers across the artboards.", [
      {
        type: 'callout',
        tone: 'confirm',
        title: 'Delete 14 hidden layers?',
        body: 'They are spread across 3 artboards. You can undo this from history.',
        buttons: [
          { label: 'Delete', role: 'primary', action: 'delete' },
          { label: 'Cancel', role: 'ghost', action: 'cancel' },
        ],
      },
    ]),
    next: { delete: 'undo' },
  },
  {
    id: 'warning',
    title: 'Warning',
    user: 'Flatten everything for export',
    events: standard('Checking what flattening will change.', [
      {
        type: 'callout',
        tone: 'warning',
        title: 'Text will turn into outlines',
        body: "Flattening converts 6 editable text layers to outlines. You won't be able to edit the text after.",
        buttons: [
          { label: 'Flatten', role: 'primary', action: 'flatten' },
          { label: 'Keep editable', role: 'ghost', action: 'keep' },
        ],
      },
    ]),
  },
  {
    id: 'error',
    title: 'Error',
    user: 'Upscale the hero photo 4×',
    events: standard("I'll upscale hero-photo.png.", [
      {
        type: 'callout',
        tone: 'error',
        title: "Couldn't upscale hero-photo.png",
        body: 'The image is already 6000 px wide, which is the upscale limit.',
        buttons: [{ label: 'Upscale 2× instead', role: 'secondary', action: 'upscale-2x' }],
      },
    ]),
    next: { 'upscale-2x': 'undo' },
  },
  // Protocol cases (section 6).
  {
    id: 'offline',
    title: 'Lỗi hệ thống giữa chừng',
    user: 'Export all formats',
    events: [
      { at: 1000, event: { type: 'lead', text: "I'll export every format." } },
      { at: 1600, event: { type: 'step', ...STEPS[0] } },
      { at: 2600, event: { type: 'error', message: 'Connection lost. Nothing was changed.' } },
    ],
  },
  {
    id: 'silent',
    title: 'Agent im lặng 60s',
    user: 'Check the print bleed',
    events: [
      { at: 1000, event: { type: 'lead', text: "I'll check the bleed on every artboard." } },
      { at: 1600, event: { type: 'step', ...STEPS[0] } },
    ],
  },
  {
    id: 'messy',
    title: 'Agent gửi sai thứ tự, quá nhanh',
    user: 'Tidy up the layout',
    events: [
      // No lead, steps 100ms apart, a note, a second lead, then a fast answer:
      // the orchestrator adds "Working on it.", paces the steps, drops the extra lead.
      { at: 100, event: { type: 'step', ...STEPS[0] } },
      { at: 200, event: { type: 'note', text: 'Two text layers overlap the illustration.' } },
      { at: 300, event: { type: 'step', ...STEPS[1] } },
      { at: 400, event: { type: 'lead', text: 'This lead comes too late and is dropped.' } },
      { at: 500, event: { type: 'step', ...STEPS[2] } },
      {
        at: 600,
        event: {
          type: 'answer',
          blocks: [
            {
              type: 'text',
              text: 'Aligned the headline and moved the date clear of the illustration.',
            },
          ],
        },
      },
    ],
  },
  {
    id: 'invalid',
    title: 'Answer sai luật ghép',
    user: 'Give me two choices',
    events: quick([
      {
        type: 'callout',
        tone: 'confirm',
        title: 'Two primaries',
        body: 'This answer breaks the rules on purpose.',
        buttons: [
          { label: 'One', role: 'primary', action: 'one' },
          { label: 'Two', role: 'primary', action: 'two' },
        ],
      },
      { type: 'text', text: 'A block after a callout.' },
    ]),
  },
  // Time divider (section 3).
  {
    id: 'away',
    title: 'Vắng 30 phút',
    user: 'alo',
    earlier: {
      user: 'Make the headline feel more premium',
      reply:
        'Switch the headline to a high-contrast serif and open the tracking slightly. Weekend Club stays playful but reads more editorial.',
      userMinutesAgo: 34,
      doneMinutesAgo: 32,
    },
    events: [
      {
        at: 600,
        event: {
          type: 'answer',
          blocks: [{ type: 'text', text: 'Welcome back! Want to keep going with the headline?' }],
        },
      },
    ],
  },
  ...TOOL_SCENARIOS,
];

/** Any plain message while a test chat is open: a short scripted reply. */
export const FOLLOW_UP: Scenario = {
  id: 'follow-up',
  title: 'Follow-up',
  user: '',
  events: [
    {
      at: 600,
      event: {
        type: 'answer',
        blocks: [{ type: 'text', text: 'Got it. Type /test to see the scripted scenarios.' }],
      },
    },
  ],
};

/** The reply to a bare or unknown `/test`: every scenario id. */
export const TEST_HELP: Scenario = {
  id: 'help',
  title: 'Danh sách kịch bản',
  user: '/test',
  events: quick([
    {
      type: 'text',
      text: `Type **/test <id>** to run a scenario: ${SCENARIOS.filter((item) => !item.hidden)
        .map((item) => `**${item.id}** (${item.title})`)
        .join(', ')}.`,
    },
  ]),
};
