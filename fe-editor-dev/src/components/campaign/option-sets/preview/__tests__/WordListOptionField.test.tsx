import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { createDefaultArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import { WORDCLOUD_BUYER_INPUT } from '@makeit-pod/core/artwork/layers/wordcloud/personalization';
import { createDefaultArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/defaults';
import { WORDSEARCH_BUYER_INPUT } from '@makeit-pod/core/artwork/layers/wordsearch/personalization';
import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import type { WordListInput } from '../fields/wordGroupRule';
import WordListOptionField from '../fields/WordListOptionField';

const at = { x: 0, y: 0, zCoordinate: 1 };
/** The seller's Word Search: a 10×10 grid. */
const wordsearchLayer = createDefaultArtworkWordsearchLayer({ ...at, id: '249' });
const wordcloudLayer = createDefaultArtworkWordcloudLayer({ ...at, id: '251' });

const option: CampaignOption = {
  id: 'set-1',
  type: 'text_input',
  label: 'Words',
  origin: 'default',
  sourceElementId: '249',
  sourceBinding: { kind: 'ARTWORK_LAYER', artworkId: 150, facet: 'BASELINE' },
  settings: { ...createOptionSettings('text_input'), placeholder: 'e.g. Family' },
};

/** The field inside a parent that keeps the value, as the campaign preview does. */
function Harness({
  initial = '',
  onText,
  outside,
  input = WORDSEARCH_BUYER_INPUT,
  sourceLayer = wordsearchLayer,
}: {
  initial?: string;
  onText: (text: string) => void;
  outside?: string;
  input?: WordListInput;
  sourceLayer?: SelectableArtworkLayer;
}) {
  const [text, setText] = useState(initial);
  return (
    <>
      <WordListOptionField
        option={option}
        value={{ text, valueId: null, upload: null }}
        isActive={false}
        input={input}
        sourceLayer={sourceLayer}
        facet='BASELINE'
        onChange={(patch) => {
          setText(patch.text ?? '');
          onText(patch.text ?? '');
        }}
      />
      {outside !== undefined && (
        <button type='button' onClick={() => setText(outside)}>
          set from outside
        </button>
      )}
    </>
  );
}

const typeWord = (field: HTMLElement, word: string) => {
  fireEvent.change(field, { target: { value: word } });
  fireEvent.keyDown(field, { key: 'Enter' });
};

describe('WordListOptionField, one group (Word Search)', () => {
  const field = () => screen.getByLabelText('Words') as HTMLInputElement;

  it('shows one tag field named by the option, with its placeholder', () => {
    render(<Harness onText={vi.fn()} />);
    expect(field().placeholder).toBe('e.g. Family');
  });

  it('sends the committed tags as the option text', () => {
    const onText = vi.fn();
    render(<Harness onText={onText} />);
    typeWord(field(), 'Family');
    typeWord(field(), 'Love');
    expect(onText).toHaveBeenLastCalledWith('Family\nLove');
    expect(screen.getByText('Family')).toBeTruthy();
  });

  it('does not send a word still being typed', () => {
    const onText = vi.fn();
    render(<Harness onText={onText} />);
    fireEvent.change(field(), { target: { value: 'Fam' } });
    expect(onText).not.toHaveBeenCalled();
  });

  it('refuses a word the input does not allow, with its message', () => {
    const onText = vi.fn();
    render(<Harness onText={onText} />);
    typeWord(field(), 'Rock4');
    expect(screen.getByText('Only letters a–z, A–Z are allowed')).toBeTruthy();
    expect(onText).not.toHaveBeenCalled();
  });

  it('starts from the saved text, read as a storefront wrote it, and follows outside changes', () => {
    const onText = vi.fn();
    render(<Harness initial='Home, Sweet' outside='' onText={onText} />);
    expect(screen.getByText('Home')).toBeTruthy();
    expect(screen.getByText('Sweet')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'set from outside' }));
    expect(screen.queryByText('Home')).toBeNull();
    expect(onText).not.toHaveBeenCalled();
  });

  it('says why the words cannot be drawn in the source grid', async () => {
    render(<Harness onText={vi.fn()} />);
    typeWord(field(), 'Supercalifragilistic');
    expect(await screen.findByText('Too long for this grid: Supercalifragilistic')).toBeTruthy();
  });

  it('shows no error for words that fit', async () => {
    render(<Harness onText={vi.fn()} />);
    typeWord(field(), 'Family');
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('WordListOptionField, two groups (Word Cloud)', () => {
  const renderCloud = (onText: (text: string) => void, initial = '') =>
    render(
      <Harness
        onText={onText}
        initial={initial}
        input={WORDCLOUD_BUYER_INPUT}
        sourceLayer={wordcloudLayer}
      />,
    );
  const main = () => screen.getByLabelText('Main words');
  const others = () => screen.getByLabelText('Other words');

  it('shows a labelled field per group', () => {
    renderCloud(vi.fn());
    expect(main()).toBeTruthy();
    expect(others()).toBeTruthy();
  });

  it('writes both groups into the one text', () => {
    const onText = vi.fn();
    renderCloud(onText);
    typeWord(main(), 'Family');
    typeWord(others(), 'Summer 24');
    expect(onText).toHaveBeenLastCalledWith('Family\nSummer 24');
  });

  it('marks an empty first group, and sends nothing once every tag is gone', () => {
    const onText = vi.fn();
    renderCloud(onText);
    typeWord(others(), 'Love');
    expect(onText).toHaveBeenLastCalledWith('-\nLove');

    fireEvent.click(screen.getByRole('button', { name: /Remove Love/i }));
    expect(onText).toHaveBeenLastCalledWith('');
  });
});
