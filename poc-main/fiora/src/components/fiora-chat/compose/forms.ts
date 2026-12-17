import type { BadgeTone } from '../parts/Badge';
import type { NamingPreset } from './naming';
import type { TextAlign } from '../parts/FieldRow';
import type { PreviewRegion } from '../parts/ReferencePreview';

/**
 * Forms: a Question card whose Options slot holds richer controls (sources,
 * text blocks, field rows, name rows). The agent sends one as the last block of
 * an answer; the card's primary button counts as the user's next message.
 */

export interface FormSource {
  name: string;
  meta: string;
  thumb?: string;
  /** Can't be used; `meta` says why. */
  disabled?: boolean;
}

export interface FormTextBlock {
  title: string;
  meta: string;
  text: string;
  font: string;
  size: number;
  align: TextAlign;
  badge?: { tone: BadgeTone; label: string };
  /** Low-confidence blocks start unselected. */
  selected: boolean;
  region: PreviewRegion;
}

export interface CustomStyle {
  prefix: string;
  separator: string;
  letterCase: string;
  suffix: string;
  numbering: boolean;
}

export type AgentForm =
  /** Pick the reference image (Source options + Upload). Nothing is pre-selected. */
  | { kind: 'source'; sources: FormSource[]; upload?: boolean }
  /** Pick which text block goes into the selected textbox, or all of them. */
  | {
      kind: 'pickText';
      image: string;
      blocks: { text: string; region: PreviewRegion }[];
      /** Start with "All text" picked. */
      initialAll?: boolean;
    }
  /** Check extracted text blocks before creating layers. */
  | { kind: 'reviewText'; image: string; blocks: FormTextBlock[]; fonts: string[] }
  /** Which layers to rename when nothing is selected. */
  | { kind: 'renameScope'; layoutName: string; layoutLayers: number }
  /** Naming presets, with Custom opening the custom style setup in place. */
  | {
      kind: 'namingStyle';
      count: number;
      presets: { label: string; example: string; preset: NamingPreset }[];
      custom: CustomStyle;
      samples: { oldName: string; words: string }[];
      /** Default names of the layers being renamed (for the canvas's ghost names). */
      targets: string[];
      /** Open straight on the custom setup. */
      startCustom?: boolean;
    }
  /**
   * Inline rename in the Layer panel (shown in chat for testing): the AI icon
   * opens Name suggestions; picking fills the field, Enter saves, Esc reverts.
   */
  | { kind: 'inlineRename'; name: string; suggestions: string[]; more: string[] }
  /** Review new names before applying. */
  | {
      kind: 'names';
      rows: { oldName: string; newName: string }[];
      /** In-card Regenerate cycles these sets; without it, `secondary` ends the card. */
      alternatives?: string[][];
      secondary?: { label: string; action: string };
    };

export const SEPARATORS = ['Underscore _', 'Hyphen -', 'Space', 'Dot .'];
export const LETTER_CASES = ['lowercase', 'UPPERCASE', 'Title Case', 'camelCase'];

const SEPARATOR_CHAR: Record<string, string> = {
  'Underscore _': '_',
  'Hyphen -': '-',
  Space: ' ',
  'Dot .': '.',
};

function cased(words: string[], letterCase: string, separator: string) {
  switch (letterCase) {
    case 'UPPERCASE':
      return words.map((word) => word.toUpperCase()).join(separator);
    case 'Title Case':
      return words.map((word) => word[0].toUpperCase() + word.slice(1)).join(separator);
    case 'camelCase':
      return words
        .map((word, index) => (index ? word[0].toUpperCase() + word.slice(1) : word))
        .join('');
    default:
      return words.map((word) => word.toLowerCase()).join(separator);
  }
}

/** A layer name in a custom style. Empty segments are dropped, so no stray separators. */
export function customName(style: CustomStyle, words: string, index: number) {
  const separator = SEPARATOR_CHAR[style.separator] ?? '_';
  const parts = [
    style.prefix.trim(),
    cased(words.toLowerCase().split(/\s+/).filter(Boolean), style.letterCase, separator),
    style.suffix.trim(),
    style.numbering ? String(index + 1).padStart(2, '0') : '',
  ];
  return parts.filter(Boolean).join(separator);
}
