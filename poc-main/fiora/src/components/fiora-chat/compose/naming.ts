/**
 * Mock naming knowledge for the Rename scenarios: what the agent "sees" in each
 * sample layer, and the names each naming style gives it.
 */
export interface LayerMeaning {
  /** Layer kind as a name prefix ('' for frames). */
  kind: string;
  /** What the layer shows, in plain words. */
  words: string;
  /** Role-based wording, when it differs. */
  role?: string;
  /** snake_case override, when the kind belongs in the words. */
  snake?: string;
}

/** Keyed by the layer's default (original) name. */
export const LAYER_MEANINGS: Record<string, LayerMeaning> = {
  Headline: { kind: 'Text', words: 'headline', role: 'title' },
  'poster-ref.png': { kind: 'Image', words: 'weekend poster' },
  'flyer-scan.jpg': { kind: 'Image', words: 'market flyer' },
  'sunset-photo.jpg': { kind: 'Image', words: 'sunset sea', role: 'backdrop' },
  Layout: { kind: '', words: 'main character', role: 'hero' },
  'Image 1': { kind: 'Image', words: 'cat portrait', role: 'hero pet' },
  'Image 2': { kind: 'Image', words: 'cat sleeping', role: 'pet detail' },
  Vector: { kind: 'Vector', words: 'decorative stars', role: 'sparkle accent' },
  'Vector 2': { kind: 'Vector', words: 'wavy line', role: 'divider' },
  'Group 7': { kind: 'Group', words: 'badge set', role: 'badges' },
  Ellipse: { kind: 'Shape', words: 'sun dot', role: 'accent' },
  Background: { kind: 'Background', words: 'cream', snake: 'background_cream', role: 'base' },
};

const title = (words: string) =>
  words
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');

export type NamingPreset = 'Latest' | 'Clear & simple' | 'Role-based' | 'Structured' | 'snake_case';

/** The name a preset gives a layer; `index` numbers Structured names. */
export function presetName(original: string, preset: NamingPreset, index = 0) {
  const meaning = LAYER_MEANINGS[original];
  if (!meaning) return original;
  switch (preset) {
    case 'Clear & simple':
      return title(meaning.words);
    case 'Role-based':
      return title(meaning.role ?? meaning.words);
    case 'Structured':
      return [
        meaning.kind || 'Frame',
        title(meaning.words.split(' ')[0]),
        String(index + 1).padStart(2, '0'),
      ].join(' - ');
    case 'snake_case':
      return meaning.snake ?? meaning.words.toLowerCase().replace(/\s+/g, '_');
    default:
      return meaning.kind ? `${meaning.kind} - ${title(meaning.words)}` : title(meaning.words);
  }
}

export const wordsFor = (original: string) =>
  LAYER_MEANINGS[original]?.words ?? original.toLowerCase();
