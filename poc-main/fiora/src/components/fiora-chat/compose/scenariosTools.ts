import type { SentAttachment } from '../engine/types';
import type { PreviewRegion } from '../parts/ReferencePreview';
import type { AgentAnswerBlock, AgentButton, AgentEvent } from './agent';
import type { FormTextBlock } from './forms';
import { presetName, wordsFor } from './naming';

/**
 * Scripted agents for two tools: Setup text and Rename layers. Each scenario
 * also says what the canvas shows (`canvas`), so a host with a canvas can
 * keep it in step with the chat.
 */
export interface ToolScenario {
  id: string;
  title: string;
  user: string;
  attach?: SentAttachment[];
  events: { at: number; event: AgentEvent }[];
  next?: Record<string, string>;
  /** Reached only through a button; left out of the /test list. */
  hidden?: boolean;
  canvas?: ScenarioCanvas;
}

/** A text layer the agent creates or writes, placed over `region` of the source image. */
export interface TextSpec {
  text: string;
  font: string;
  size: number;
  region: PreviewRegion;
  align?: 'left' | 'center';
  /** How the reference draws it (in its 616px-wide units), so the new layer lands right on it. */
  draw?: TextDraw;
}

export interface TextDraw {
  family: string;
  weight: number;
  size: number;
  /** Start (or middle, for `middle`) and baseline of the line. */
  x: number;
  baseline: number;
  anchor?: 'start' | 'middle';
}

/** Width the reference images are drawn at. */
export const REFERENCE_WIDTH = 616;

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Helvetica, Arial, sans-serif';

export type CanvasResult =
  /** New text layers. 'review' / 'picked' take the blocks from the answered form. */
  | { type: 'addText'; blocks: TextSpec[] | 'review'; longer?: number; unread?: PreviewRegion }
  /** The target textbox gets new text ('picked': the block chosen in the form). */
  | { type: 'updateText'; text: TextSpec | 'picked' }
  /** The targets get new names ('ghost': the names previewed in the form). */
  | { type: 'rename'; names: 'Latest' | 'snake_case' | 'ghost' }
  | { type: 'none' };

/**
 * Canvas side of a scenario, in layer ids of the host's sample document.
 * Targets are the layers selected when the user sent (the selection snapshot).
 */
export interface ScenarioCanvas {
  tool: 'text' | 'rename';
  /** Selected before a `/test` run, so the snapshot matches the story. */
  select?: string[];
  /** Names given first in a `/test` run (as if an earlier turn renamed them). */
  setup?: Record<string, string>;
  /** Image the agent reads (Setup text). */
  source?: string;
  result?: CanvasResult;
}

export const POSTER = '/fiora/samples/poster-ref.svg';
export const FLYER = '/fiora/samples/flyer-scan.svg';
export const SUNSET = '/fiora/samples/sunset-photo.svg';
export const PHOTO = '/fiora/samples/sweater-red.jpg';

export const TEXT_STEPS = [
  'Reading text content…',
  'Matching fonts and styles…',
  'Placing text from reference…',
];
export const RENAME_STEPS = [
  'Reading layer content…',
  'Applying your naming style…',
  'Renaming layers…',
];

/**
 * Flow B on the standard clock: Lead 1.0s, a status every second from 1.6s,
 * the answer a second after the last one (never before 4.6s). Every status
 * has its own canvas signal, so none is skipped to fit a shorter run.
 */
function worked(
  seconds: number,
  lead: string,
  steps: string[],
  blocks: AgentAnswerBlock[],
): ToolScenario['events'] {
  const answerAt = Math.max(1600 + steps.length * 1000, seconds * 1000 + 100);
  const gap = (answerAt - 1000 - 1600) / Math.max(1, steps.length - 1);
  return [
    { at: 1000, event: { type: 'lead', text: lead } },
    ...steps.map((status, index) => ({
      at: Math.round(1600 + index * (steps.length > 1 ? gap : 0)),
      event: { type: 'step' as const, status, title: status.replace('…', '') },
    })),
    { at: answerAt, event: { type: 'answer', blocks } },
  ];
}

/** Flow A: Thinking, then the answer. */
const quick = (blocks: AgentAnswerBlock[]): ToolScenario['events'] => [
  { at: 900, event: { type: 'answer', blocks } },
];

const button = (label: string, action: string): AgentButton => ({
  label,
  role: 'secondary',
  action,
});
const FIND = button('Find missed text', 'find-missed');
const REFINE = button('Refine typography', 'refine');
const CHANGE_STYLE = button('Change naming style', 'change-style');
const REGENERATE = button('Regenerate names', 'regenerate');

const done = (
  text: string,
  suggestions: AgentButton[] = [],
  recovery?: AgentButton,
): AgentAnswerBlock[] => [{ type: 'completion', text, suggestions, recovery }];

// Where the text sits on poster-ref (in % of the image).
export const POSTER_TEXT: TextSpec[] = [
  {
    text: 'WEEKEND CLUB',
    font: 'Fraunces Semibold',
    size: 48,
    region: { x: 7.8, y: 17.9, width: 70, height: 16.9 },
    draw: { family: SERIF, weight: 700, size: 50, x: 48, baseline: 110 },
  },
  {
    text: 'Sat 12 · 7PM',
    font: 'Inter Medium',
    size: 18,
    region: { x: 8.1, y: 52.9, width: 26, height: 8.1 },
    draw: { family: SANS, weight: 600, size: 24, x: 50, baseline: 200 },
  },
  {
    text: 'Free entry for members',
    font: 'Inter Regular',
    size: 12,
    region: { x: 53.6, y: 80.4, width: 29, height: 5.1 },
    draw: { family: SANS, weight: 400, size: 15, x: 330, baseline: 286 },
  },
];

const FLYER_TEXT: TextSpec[] = [
  {
    text: 'NIGHT MARKET',
    font: 'Inter Bold',
    size: 36,
    region: { x: 22.4, y: 20.9, width: 55, height: 15.6 },
    align: 'center',
    draw: { family: SANS, weight: 700, size: 46, x: 308, baseline: 110, anchor: 'middle' },
  },
  {
    text: 'Friday 7 PM · North Hall',
    font: 'Inter Regular',
    size: 18,
    region: { x: 28.2, y: 46.4, width: 43.8, height: 8.1 },
    align: 'center',
    draw: { family: SANS, weight: 400, size: 24, x: 308, baseline: 178, anchor: 'middle' },
  },
];
const FLYER_UNREAD: PreviewRegion = { x: 22, y: 72.6, width: 56, height: 6.1 };

const PICK_TEXT: AgentAnswerBlock = {
  type: 'form',
  question: 'Which text should go in this textbox?',
  form: {
    kind: 'pickText',
    image: POSTER,
    blocks: POSTER_TEXT.map(({ text, region }) => ({ text, region })),
  },
};

const REVIEW_BLOCKS: FormTextBlock[] = [
  {
    title: 'Text 1',
    meta: 'Headline',
    badge: { tone: 'neutral', label: '96%' },
    ...POSTER_TEXT[0],
    align: 'left',
    selected: true,
  },
  {
    title: 'Text 2',
    meta: 'Date line',
    badge: { tone: 'neutral', label: 'Font match' },
    ...POSTER_TEXT[1],
    align: 'left',
    selected: true,
  },
  {
    title: 'Text 3',
    meta: 'Small print',
    badge: { tone: 'warning', label: 'Needs review' },
    ...POSTER_TEXT[2],
    text: 'Free entry*',
    align: 'left',
    selected: false,
  },
];

const FONTS = [
  'Fraunces Semibold',
  'Inter Medium',
  'Inter Regular',
  'Playfair Display Bold',
  'DM Sans Medium',
];

const SOURCE_QUESTION: AgentAnswerBlock = {
  type: 'form',
  question: 'Which artwork should I read the text from?',
  form: {
    kind: 'source',
    sources: [
      { name: 'poster-ref.png', meta: 'On canvas · Layout #1', thumb: POSTER },
      { name: 'hero-photo.jpg', meta: 'In your assets', thumb: PHOTO },
    ],
    upload: true,
  },
};

// Sample layers (ids of the host's sample document).
const FIVE = ['layout', 'image-1', 'image-2', 'vector', 'background'];
const FIVE_NAMES = ['Layout', 'Image 1', 'Image 2', 'Vector', 'Background'];
const TEN = [...FIVE, 'headline', 'poster', 'flyer', 'vector-2', 'group-7'];
const RENAMED: Record<string, string> = Object.fromEntries(
  FIVE.map((id, index) => [id, presetName(FIVE_NAMES[index], 'Latest')]),
);

const NAMING_STYLE: AgentAnswerBlock = {
  type: 'form',
  question: 'Choose a naming style',
  form: {
    kind: 'namingStyle',
    count: 5,
    // Ordered so the three preview samples come first (their numbers match the ghosts).
    targets: ['Layout', 'Image 1', 'Vector', 'Image 2', 'Background'],
    presets: [
      { label: 'Latest', example: 'Image - Cat Portrait', preset: 'Latest' },
      { label: 'Clear & simple', example: 'Cat Portrait', preset: 'Clear & simple' },
      { label: 'Role-based', example: 'Hero Pet', preset: 'Role-based' },
      { label: 'Structured', example: 'Image - Cat - 01', preset: 'Structured' },
    ],
    custom: {
      prefix: 'IMG',
      separator: 'Underscore _',
      letterCase: 'lowercase',
      suffix: '',
      numbering: true,
    },
    samples: ['Layout', 'Image 1', 'Vector'].map((oldName) => ({
      oldName,
      words: wordsFor(oldName),
    })),
  },
};

const TEXT_LEAD = "I'll read the text in poster-ref.png and recreate it as editable layers.";
const FILL_LEAD = "I'll read poster-ref.png and set up the selected textbox.";
const RENAME_LEAD = "I'll give these 5 layers clearer names.";
const READ = TEXT_STEPS.slice(0, 2);

const poster = (result?: CanvasResult, select = ['poster']): ScenarioCanvas => ({
  tool: 'text',
  select,
  source: 'poster',
  result,
});
const headline = (result?: CanvasResult): ScenarioCanvas => ({
  tool: 'text',
  select: ['headline'],
  source: 'poster',
  result,
});
const rename = (
  result?: CanvasResult,
  select = FIVE,
  setup?: Record<string, string>,
): ScenarioCanvas => ({ tool: 'rename', select, setup, result });

export const TOOL_SCENARIOS: ToolScenario[] = [
  // ── Setup text ───────────────────────────────────────────────
  {
    id: 'text-direct',
    title: 'Chọn ảnh → làm luôn',
    user: 'Extract text from this image',
    canvas: poster({ type: 'addText', blocks: POSTER_TEXT }),
    events: worked(
      6,
      TEXT_LEAD,
      TEXT_STEPS,
      done('I recreated 3 editable text layers and placed them to match your reference.', [
        FIND,
        REFINE,
      ]),
    ),
  },
  {
    id: 'text-no-ref',
    title: 'Chọn textbox, chưa có ảnh mẫu',
    user: 'Set up this textbox',
    canvas: { tool: 'text', select: ['headline'] },
    events: quick([SOURCE_QUESTION]),
    next: { use: 'text-filled' },
  },
  {
    id: 'text-filled',
    title: 'Đã điền textbox',
    user: 'Use poster-ref.png',
    hidden: true,
    canvas: headline({ type: 'updateText', text: POSTER_TEXT[0] }),
    events: worked(4, FILL_LEAD, TEXT_STEPS, done('Updated the selected textbox.', [REFINE])),
  },
  {
    id: 'text-create',
    title: 'Create text with AI (Text panel)',
    user: 'Create text from an artwork',
    hidden: true,
    canvas: { tool: 'text', select: [] },
    events: quick([SOURCE_QUESTION]),
    next: { use: 'text-created' },
  },
  {
    id: 'text-created',
    title: 'Đã tạo chữ từ ảnh',
    user: 'Use poster-ref.png',
    hidden: true,
    canvas: poster({ type: 'addText', blocks: POSTER_TEXT }, []),
    events: worked(
      6,
      TEXT_LEAD,
      TEXT_STEPS,
      done('I recreated 3 editable text layers and placed them to match your reference.', [
        FIND,
        REFINE,
      ]),
    ),
  },
  {
    id: 'text-one-block',
    title: 'Ảnh chỉ có 1 khối chữ',
    user: 'Set up this textbox from poster-ref.png',
    canvas: headline({ type: 'updateText', text: POSTER_TEXT[0] }),
    events: worked(
      4,
      FILL_LEAD,
      TEXT_STEPS,
      done('Updated the selected textbox with "WEEKEND CLUB".', [REFINE]),
    ),
  },
  {
    id: 'text-pick-block',
    title: 'Ảnh có nhiều khối chữ',
    user: 'Set up this textbox from poster-ref.png',
    canvas: headline(),
    events: worked(5, FILL_LEAD, READ, [PICK_TEXT]),
    next: { apply: 'text-picked', all: 'text-all-done' },
  },
  {
    id: 'text-picked',
    title: 'Đã chọn 1 khối',
    user: 'Use "WEEKEND CLUB"',
    hidden: true,
    canvas: headline({ type: 'updateText', text: 'picked' }),
    events: worked(3, FILL_LEAD, TEXT_STEPS, done('Updated the selected textbox.', [REFINE])),
  },
  {
    id: 'text-all',
    title: 'Chọn All text',
    user: 'Set up this textbox from poster-ref.png',
    canvas: headline(),
    events: worked(5, FILL_LEAD, READ, [
      {
        ...PICK_TEXT,
        form: {
          ...(PICK_TEXT as Extract<AgentAnswerBlock, { type: 'form' }>).form,
          initialAll: true,
        },
      } as AgentAnswerBlock,
    ]),
    next: { apply: 'text-picked', all: 'text-all-done' },
  },
  {
    id: 'text-all-done',
    title: 'Đã tạo 3 layer',
    user: 'Generate 3 text layers',
    hidden: true,
    canvas: headline({ type: 'addText', blocks: POSTER_TEXT }),
    events: worked(
      6,
      TEXT_LEAD,
      TEXT_STEPS,
      done("Created 3 text layers. Your selected textbox wasn't changed.", [FIND, REFINE]),
    ),
  },
  {
    id: 'text-review',
    title: 'Xem trước rồi mới tạo',
    user: 'Extract the text, but let me check it first',
    canvas: poster(),
    events: worked(6, TEXT_LEAD, READ, [
      {
        type: 'form',
        question: 'I found 3 text blocks. Check them before I create the layers.',
        form: { kind: 'reviewText', image: POSTER, blocks: REVIEW_BLOCKS, fonts: FONTS },
      },
    ]),
    next: { generate: 'text-review-done' },
  },
  {
    id: 'text-review-done',
    title: 'Đã tạo sau review',
    user: 'Generate 2 text layers',
    hidden: true,
    canvas: poster({ type: 'addText', blocks: 'review' }),
    events: worked(4, TEXT_LEAD, TEXT_STEPS, done('Created 2 text layers.', [FIND, REFINE])),
  },
  {
    id: 'text-blurry',
    title: 'Chữ khó đọc',
    user: 'Extract text from this image',
    canvas: {
      tool: 'text',
      select: ['flyer'],
      source: 'flyer',
      result: { type: 'addText', blocks: FLYER_TEXT, unread: FLYER_UNREAD },
    },
    events: worked(
      7,
      "I'll read the text in flyer-scan.jpg and recreate it as editable layers.",
      TEXT_STEPS,
      done('I created 2 text layers. One block was too blurry to read, so I left it out.', [
        FIND,
        REFINE,
      ]),
    ),
  },
  {
    id: 'text-none',
    title: 'Không có chữ',
    user: 'Extract text from this image',
    canvas: { tool: 'text', select: ['sunset'], source: 'sunset', result: { type: 'none' } },
    events: worked(
      4,
      "I'll read the text in sunset-photo.jpg and recreate it as editable layers.",
      TEXT_STEPS.slice(0, 1),
      done(
        "I couldn't find any text in this image.",
        [FIND],
        button('Choose another artwork', 'choose-artwork'),
      ),
    ),
    next: { 'choose-artwork': 'text-choose' },
  },
  {
    id: 'text-choose',
    title: 'Chọn ảnh khác',
    user: 'Choose another artwork',
    hidden: true,
    canvas: { tool: 'text' },
    events: quick([SOURCE_QUESTION]),
    next: { use: 'text-created' },
  },
  {
    id: 'text-overflow',
    title: 'Chữ tràn layout',
    user: 'Extract text from this image',
    canvas: poster({ type: 'addText', blocks: POSTER_TEXT, longer: 1 }),
    events: worked(
      6,
      TEXT_LEAD,
      TEXT_STEPS,
      done(
        "I recreated 3 editable text layers. The date line didn't fit Layout #1, so I made it 10% smaller.",
        [REFINE],
      ),
    ),
  },
  // ── Rename layers ────────────────────────────────────────────
  {
    id: 'rename-direct',
    title: 'Rename luôn',
    user: 'Rename these layers',
    canvas: rename({ type: 'rename', names: 'Latest' }),
    events: worked(
      2,
      RENAME_LEAD,
      RENAME_STEPS,
      done('Renamed 5 layers.', [CHANGE_STYLE, REGENERATE]),
    ),
    next: { 'change-style': 'rename-style', regenerate: 'rename-regen' },
  },
  {
    id: 'rename-inline',
    title: 'Rename trong Layer panel (không qua chat)',
    user: 'Rename a layer in the Layer panel',
    canvas: { tool: 'rename', select: ['image-1'] },
    events: quick([
      {
        type: 'form',
        question: 'Layer panel',
        form: {
          kind: 'inlineRename',
          name: 'Image 1',
          suggestions: ['Image - Cat Portrait', 'Image - Personalized Cat', 'Image - Pet Portrait'],
          more: ['Image - Tabby Cat', 'Image - Kitten Portrait', 'Image - Cat Illustration'],
        },
      },
    ]),
  },
  {
    id: 'rename-scope',
    title: 'Chưa chọn layer',
    user: 'Rename layers',
    canvas: rename(undefined, []),
    events: quick([
      {
        type: 'form',
        question: 'Which layers would you like me to rename?',
        form: { kind: 'renameScope', layoutName: 'Layout #1', layoutLayers: 12 },
      },
    ]),
    next: { rename: 'rename-scoped' },
  },
  {
    id: 'rename-scoped',
    title: 'Đã rename theo phạm vi',
    user: 'Rename layers',
    hidden: true,
    canvas: rename({ type: 'rename', names: 'Latest' }, []),
    events: worked(
      2,
      "I'll give these layers clearer names.",
      RENAME_STEPS,
      done('Renamed the layers.', [CHANGE_STYLE, REGENERATE]),
    ),
    next: { 'change-style': 'rename-style', regenerate: 'rename-regen' },
  },
  {
    id: 'rename-rule',
    title: 'Có quy tắc rõ',
    user: 'Rename these using snake_case',
    canvas: rename({ type: 'rename', names: 'snake_case' }),
    events: worked(
      2,
      "I'll rename these 5 layers in snake_case.",
      RENAME_STEPS,
      done("Renamed 5 layers using snake_case. I'll use this style next time.", [CHANGE_STYLE]),
    ),
    next: { 'change-style': 'rename-style' },
  },
  {
    id: 'rename-style',
    title: 'Đổi kiểu đặt tên',
    user: 'Change naming style',
    canvas: rename(undefined, FIVE, RENAMED),
    events: quick([NAMING_STYLE]),
    next: { apply: 'rename-styled', 'apply-custom': 'rename-custom-done' },
  },
  {
    id: 'rename-styled',
    title: 'Đã đổi theo preset',
    user: 'Apply 5 names',
    hidden: true,
    canvas: rename({ type: 'rename', names: 'ghost' }),
    events: worked(
      2,
      "I'll rename the 5 layers in the style you picked.",
      RENAME_STEPS,
      done('Renamed 5 layers.'),
    ),
  },
  {
    id: 'rename-custom',
    title: 'Custom naming style',
    user: 'Change naming style',
    canvas: rename(undefined, FIVE, RENAMED),
    events: quick([
      {
        ...NAMING_STYLE,
        form: {
          ...(NAMING_STYLE as Extract<AgentAnswerBlock, { type: 'form' }>).form,
          startCustom: true,
        },
      } as AgentAnswerBlock,
    ]),
    next: { apply: 'rename-styled', 'apply-custom': 'rename-custom-done' },
  },
  {
    id: 'rename-custom-done',
    title: 'Đã đổi theo custom',
    user: 'Apply 5 names',
    hidden: true,
    canvas: rename({ type: 'rename', names: 'ghost' }),
    events: worked(
      2,
      "I'll rename the 5 layers in your custom style.",
      RENAME_STEPS,
      done('Renamed 5 layers using your custom style.', [REGENERATE]),
    ),
    next: { regenerate: 'rename-regen' },
  },
  {
    id: 'rename-preview',
    title: 'Xem trước rồi mới đổi',
    user: 'Suggest names before renaming',
    canvas: rename(undefined, ['layout', 'image-1', 'image-2']),
    events: worked(
      3,
      "I'll suggest new names for the 3 selected layers.",
      RENAME_STEPS.slice(0, 2),
      [
        {
          type: 'form',
          question: 'Here are new names for 3 layers. Edit any before applying.',
          form: {
            kind: 'names',
            rows: [
              { oldName: 'Layout', newName: 'Main Character' },
              { oldName: 'Image 1', newName: 'Image - Cat Portrait' },
              { oldName: 'Image 2', newName: 'Image - Cat Portrait' },
            ],
            alternatives: [
              ['Main Character', 'Image - Cat Portrait', 'Image - Cat Portrait'],
              ['Hero Figure', 'Image - Tabby Cat', 'Image - Sleeping Cat'],
              ['Main Subject', 'Image - Cat Close-up', 'Image - Cat on Rug'],
            ],
          },
        },
      ],
    ),
    next: { apply: 'rename-applied' },
  },
  {
    id: 'rename-applied',
    title: 'Đã áp tên',
    user: 'Apply 3 names',
    hidden: true,
    canvas: rename({ type: 'rename', names: 'ghost' }, []),
    events: worked(
      1,
      "I'll apply the names.",
      RENAME_STEPS.slice(2),
      done('Renamed 3 layers.', [CHANGE_STYLE]),
    ),
    next: { 'change-style': 'rename-style' },
  },
  {
    id: 'rename-regen',
    title: 'Regenerate names',
    user: 'Regenerate names',
    canvas: rename(undefined, ['layout', 'image-1', 'vector'], RENAMED),
    events: worked(
      2,
      "I'll suggest another set of names in the same style.",
      RENAME_STEPS.slice(0, 2),
      [
        {
          type: 'form',
          question: "Here's another set of names. Same style, different wording.",
          form: {
            kind: 'names',
            rows: [
              { oldName: 'Main Character', newName: 'Hero Figure' },
              { oldName: 'Image - Cat Portrait', newName: 'Image - Tabby Cat' },
              { oldName: 'Vector - Decorative Stars', newName: 'Vector - Sparkles' },
            ],
            secondary: { label: 'Keep current', action: 'keep' },
          },
        },
      ],
    ),
    next: { apply: 'rename-applied' },
  },
  {
    id: 'rename-partial',
    title: 'Hỏng một phần',
    user: 'Rename these layers',
    canvas: rename({ type: 'rename', names: 'Latest' }, TEN),
    events: worked(
      3,
      "I'll give these 10 layers clearer names.",
      RENAME_STEPS,
      done(
        "Renamed 8 of 10 layers. 2 locked layers couldn't be renamed.",
        [],
        button('Retry 2 layers', 'retry-locked'),
      ),
    ),
    next: { 'retry-locked': 'rename-still-locked' },
  },
  {
    id: 'rename-still-locked',
    title: 'Vẫn bị khoá',
    user: 'Retry 2 layers',
    hidden: true,
    canvas: rename({ type: 'rename', names: 'Latest' }, ['vector-2', 'group-7']),
    events: worked(
      2,
      "I'll try the 2 locked layers again.",
      RENAME_STEPS.slice(0, 1),
      done(
        'These 2 layers are still locked. Unlock them in the Layers panel first.',
        [],
        button('Retry 2 layers', 'retry-locked'),
      ),
    ),
    next: { 'retry-locked': 'rename-still-locked' },
  },
  {
    id: 'rename-unlocked',
    title: 'Đã mở khoá',
    user: 'Retry 2 layers',
    hidden: true,
    canvas: rename({ type: 'rename', names: 'Latest' }, ['vector-2', 'group-7']),
    events: worked(
      2,
      "I'll rename the 2 layers you unlocked.",
      RENAME_STEPS,
      done('Renamed 2 layers.'),
    ),
  },
];
