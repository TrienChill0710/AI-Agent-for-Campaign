'use client';

import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import { SquareRoundCorner } from 'lucide-react';
import CellSpacingIcon from '@/assets/icons/artwork/cell-spacing.svg';
import Button from '@/components/system/Button/Button';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import toast from '@/components/system/Toast/Toast';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import WordTagInput from '@/components/artwork/editor/panels/shared/WordTagInput';
import { useSelectedLayer } from '@/hooks/artwork/editor/useSelectedLayer';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  DEFAULT_CROSSWORD_TILE_CORNER_RADIUS,
  DEFAULT_CROSSWORD_TILE_GAP,
} from '@makeit-pod/core/artwork/layers/crossword/defaults';
import {
  MAX_WORD_COUNT,
  findDuplicateCrosswordWords,
  findNonIntersectingCrosswordWords,
  findTooLongCrosswordWords,
  findTooShortCrosswordWords,
  sanitizeCrosswordWord,
  splitCrosswordInput,
} from '@makeit-pod/core/artwork/layers/crossword/validate';
import type { ArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/schema';
import {
  generateCrosswordFromWords,
  patchCrosswordConfig,
  setCrosswordWords,
} from '@makeit-pod/core/artwork/layers/crossword/commands';

const CELL_VALUE_MIN = 0;
const CELL_VALUE_MAX = 100;

const EMPTY_MESSAGE = 'Content cannot be empty';
const INVALID_CHARS_MESSAGE = 'Words must contain alphabetic characters';
const SEPARATOR_PATTERN = /[\s,]/;

export default function CrosswordContentSection(): React.ReactElement {
  const { selectedLayoutId, selectedLayer: selectedCrosswordLayer } = useSelectedLayer('crossword');
  const layerId = selectedCrosswordLayer?.id ?? null;
  const words = selectedCrosswordLayer?.crossword.words ?? [];
  const tileGap = selectedCrosswordLayer?.crossword.tileGap ?? 12;
  const tileCornerRadius = selectedCrosswordLayer?.crossword.tileCornerRadius ?? 12;
  const showScore = selectedCrosswordLayer?.crossword.showScore ?? true;

  const [draft, setDraft] = useState('');
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const isComposingRef = useRef(false);
  const wordsRef = useRef(words);
  wordsRef.current = words;
  const inputRef = useRef<HTMLInputElement>(null);

  const setWords = useCallback(
    (next: string[]) => {
      if (!selectedLayoutId || !layerId) return;
      useArtworkEditorStore
        .getState()
        .updateLayer(selectedLayoutId, layerId, (layer: ArtworkCrosswordLayer) =>
          setCrosswordWords(layer, next),
        );
    },
    [selectedLayoutId, layerId],
  );

  const updateConfig = useCallback(
    (patch: Partial<NonNullable<typeof selectedCrosswordLayer>['crossword']>) => {
      if (!selectedLayoutId || !layerId) return;
      useArtworkEditorStore
        .getState()
        .updateLayer(selectedLayoutId, layerId, (layer: ArtworkCrosswordLayer) =>
          patchCrosswordConfig(layer, patch),
        );
    },
    [selectedLayoutId, layerId],
  );

  const addWords = useCallback(
    (incoming: string[]) => {
      if (!incoming.length) return;
      const next = [...words, ...incoming];
      if (words.length <= MAX_WORD_COUNT && next.length > MAX_WORD_COUNT) {
        toast.warn('Exceeding 12 words may affect layout');
      }
      setWords(next);
      setInlineError(null);
    },
    [words, setWords],
  );

  const handleChange = useCallback(
    (raw: string) => {
      if (isComposingRef.current) {
        setDraft(raw);
        return;
      }

      if (SEPARATOR_PATTERN.test(raw)) {
        setDraft(raw);
        const input = inputRef.current;
        setTimeout(() => {
          const settled = input?.value ?? '';
          if (SEPARATOR_PATTERN.test(settled)) {
            const parts = settled.split(/[\s,]+/);
            const endsWithSeparator = SEPARATOR_PATTERN.test(settled.slice(-1));
            const trailing = endsWithSeparator ? '' : (parts.pop() ?? '');
            const toAdd = parts.map(sanitizeCrosswordWord).filter(Boolean);
            addWords(toAdd);
            setDraft(sanitizeCrosswordWord(trailing));
          } else {
            setDraft(sanitizeCrosswordWord(settled));
          }
        }, 0);
        return;
      }

      const sanitized = sanitizeCrosswordWord(raw);
      setDraft(sanitized);
      if (raw.length > 0 && sanitized.length === 0) {
        setInlineError(INVALID_CHARS_MESSAGE);
      } else if (inlineError) {
        setInlineError(null);
      }
    },
    [addWords, inlineError],
  );

  const handlePaste = useCallback(
    (event: React.ClipboardEvent<HTMLInputElement>) => {
      const text = event.clipboardData.getData('text');
      if (!SEPARATOR_PATTERN.test(text)) return;
      event.preventDefault();
      const pasted = splitCrosswordInput(text);
      if (pasted.length) addWords(pasted);
    },
    [addWords],
  );

  const commitDraft = useCallback(() => {
    const word = sanitizeCrosswordWord(draft);
    if (word) addWords([word]);
    setDraft('');
  }, [draft, addWords]);

  const handleComposition = useCallback(
    (event: React.CompositionEvent<HTMLInputElement>) => {
      if (event.type === 'compositionstart') {
        isComposingRef.current = true;
        return;
      }
      isComposingRef.current = false;
      handleChange(event.currentTarget.value);
    },
    [handleChange],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (isComposingRef.current || event.nativeEvent.isComposing) return;

      const input = event.currentTarget;

      if (event.key === 'Enter' || event.key === ',' || event.key === ' ') {
        event.preventDefault();
        const before = input.value;
        setTimeout(() => {
          if (input.value !== before) return;
          const word = sanitizeCrosswordWord(before);
          if (word) addWords([word]);
          setDraft('');
        }, 0);
      } else if (event.key === 'Backspace' && input.value === '' && words.length) {
        setTimeout(() => {
          if (input.value === '') {
            const current = wordsRef.current;
            if (current.length) setWords(current.slice(0, -1));
          }
        }, 0);
      }
    },
    [addWords, words, setWords],
  );

  const handleRemove = useCallback(
    (index: number) => setWords(words.filter((_, position) => position !== index)),
    [words, setWords],
  );

  const handleGenerate = useCallback(() => {
    if (!selectedLayoutId || !layerId || isGenerating) return;

    const pending = sanitizeCrosswordWord(draft);
    const effective = pending ? [...words, pending] : words;

    if (effective.length === 0) {
      setInlineError(inlineError === INVALID_CHARS_MESSAGE ? INVALID_CHARS_MESSAGE : EMPTY_MESSAGE);
      return;
    }

    if (findTooShortCrosswordWords(effective).length > 0) {
      toast.danger('Each word must contain at least 2 characters');
      return;
    }

    if (effective.length < 2) {
      toast.danger('Please enter at least 2 words to generate a crossword');
      return;
    }

    const nonIntersecting = findNonIntersectingCrosswordWords(effective);
    if (nonIntersecting.length > 0) {
      toast.danger(
        `Cannot generate: "${nonIntersecting[0]}" does not intersect with any other words`,
      );
      return;
    }

    const duplicates = findDuplicateCrosswordWords(effective);
    if (duplicates.length > 0) {
      toast.warn(`Duplicate words detected: ${duplicates.map((word) => `"${word}"`).join(', ')}`);
    }

    if (findTooLongCrosswordWords(effective).length > 0) {
      toast.warn('Word length exceeds 12 characters and may affect layout');
    }

    setInlineError(null);
    setDraft('');
    setIsGenerating(true);
    setTimeout(() => {
      const store = useArtworkEditorStore.getState();
      store.updateLayer(selectedLayoutId, layerId, (layer: ArtworkCrosswordLayer) =>
        generateCrosswordFromWords(layer, effective),
      );
      store.commitCanvas();
      setIsGenerating(false);
    }, 0);
  }, [selectedLayoutId, layerId, isGenerating, draft, words, inlineError]);

  return (
    <PanelSection title='Content'>
      <WordTagInput
        words={words}
        draft={draft}
        error={inlineError}
        hint={<>Words separated by &quot;Space&quot; or &quot;Enter&quot;</>}
        placeholder={words.length ? '' : 'Add word'}
        ariaLabel='Add word'
        inputRef={inputRef}
        onDraftChange={handleChange}
        onCommit={commitDraft}
        onRemove={handleRemove}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onComposition={handleComposition}
      />

      <Button
        variant='fill'
        color='primary'
        size='medium'
        isDisabled={isGenerating}
        onPress={handleGenerate}
        wrapperClassName='w-full'
        className='w-full!'
      >
        Generate
      </Button>

      <div className='flex items-center gap-2'>
        <LabeledNumberInput
          tooltip='Cell spacing'
          aria-label='Cell spacing'
          icon={<CellSpacingIcon width={16} height={16} />}
          value={tileGap}
          min={CELL_VALUE_MIN}
          max={CELL_VALUE_MAX}
          defaultValue={DEFAULT_CROSSWORD_TILE_GAP}
          integerOnly
          errorWhenEmpty
          onChange={(value) => updateConfig({ tileGap: value })}
        />
        <LabeledNumberInput
          tooltip='Corner Radius'
          aria-label='Corner Radius'
          icon={<SquareRoundCorner size={16} />}
          value={tileCornerRadius}
          min={CELL_VALUE_MIN}
          max={CELL_VALUE_MAX}
          defaultValue={DEFAULT_CROSSWORD_TILE_CORNER_RADIUS}
          integerOnly
          errorWhenEmpty
          onChange={(value) => updateConfig({ tileCornerRadius: value })}
        />
      </div>

      <Checkbox isSelected={showScore} onChange={(value) => updateConfig({ showScore: value })}>
        Show score
      </Checkbox>
    </PanelSection>
  );
}
