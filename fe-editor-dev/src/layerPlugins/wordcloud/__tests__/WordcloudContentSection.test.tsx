import { fireEvent, render, screen } from '@testing-library/react';
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_WORDCLOUD_CONFIG } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import { MAX_OTHER_WORDS } from '@makeit-pod/core/artwork/layers/wordcloud/engine/limits';
import type { WordcloudConfig } from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import WordcloudContentSection from '../ui/panel/WordcloudContentSection';
import { WC_MESSAGES } from '../ui/panel/wordcloud-panel-options';
import { WcRelayoutOutcome } from '../ui/wordcloud-ui.enum';

const relayout = vi.fn(async () => WcRelayoutOutcome.APPLIED);

const mainInput = () => screen.getByLabelText('Main word') as HTMLInputElement;
const otherInput = () => screen.getByLabelText('Other words') as HTMLInputElement;
const generateButton = () => screen.getByRole('button', { name: 'Generate' });
const generate = async () => {
  await act(async () => {
    fireEvent.click(generateButton());
  });
};

function setup(patch: Partial<WordcloudConfig> = {}) {
  const config = { ...DEFAULT_WORDCLOUD_CONFIG, words: ['Love', 'Home'], ...patch };
  render(<WordcloudContentSection config={config} relayout={relayout} />);
}

beforeEach(() => relayout.mockClear());

describe('WordcloudContentSection', () => {
  it('keeps spaces inside other words and ends them on comma or Enter', () => {
    setup();
    fireEvent.change(otherInput(), { target: { value: 'Summer 24,' } });
    fireEvent.change(otherInput(), { target: { value: 'Kids' } });
    fireEvent.keyDown(otherInput(), { key: 'Enter' });
    expect(screen.getByLabelText('Remove Summer 24')).toBeTruthy();
    expect(screen.getByLabelText('Remove Kids')).toBeTruthy();
  });

  it('shows an error for a refused word and leaves it in the field', () => {
    setup();
    fireEvent.change(otherInput(), { target: { value: 'Café,' } });
    expect(screen.getByText(WC_MESSAGES.otherInvalid)).toBeTruthy();
    expect(otherInput().value).toBe('Café');
  });

  it('blocks an other word past MAX_OTHER_WORDS', () => {
    setup({ words: Array.from({ length: MAX_OTHER_WORDS }, (_, i) => `W${i}`) });
    fireEvent.change(otherInput(), { target: { value: 'Extra,' } });
    expect(screen.getByText(WC_MESSAGES.otherLimit)).toBeTruthy();
  });

  it('typing never lays out; Generate lays out once with the words and a new seed', async () => {
    setup();
    fireEvent.change(otherInput(), { target: { value: 'Kids' } });
    expect(relayout).not.toHaveBeenCalled();
    await generate();
    expect(relayout).toHaveBeenCalledTimes(1);
    const [patch] = relayout.mock.calls[0] as unknown as [Partial<WordcloudConfig>];
    expect(patch).toMatchObject({ mainWords: ['FAMILY'], words: ['Love', 'Home', 'Kids'] });
    expect(patch.seed).not.toBe(DEFAULT_WORDCLOUD_CONFIG.seed);
  });

  it('needs a main word: Generate is disabled without one', () => {
    setup();
    fireEvent.click(screen.getByLabelText('Remove FAMILY'));
    expect(generateButton()).toBeDisabled();
    fireEvent.change(mainInput(), { target: { value: 'Mom' } });
    expect(generateButton()).toBeEnabled();
  });

  it('says why Generate is disabled when the main word field is empty', () => {
    setup();
    expect(screen.queryByText(WC_MESSAGES.mainRequired)).toBeNull();
    fireEvent.click(screen.getByLabelText('Remove FAMILY'));
    expect(screen.getByText(WC_MESSAGES.mainRequired)).toBeTruthy();
    expect(generateButton()).toBeDisabled();
    fireEvent.change(mainInput(), { target: { value: 'Mom' } });
    expect(screen.queryByText(WC_MESSAGES.mainRequired)).toBeNull();
  });

  it('takes up to 3 main words and lays them all out', async () => {
    setup();
    fireEvent.change(mainInput(), { target: { value: 'Smith Kids ' } });
    expect(screen.getByLabelText('Remove Kids')).toBeTruthy();
    fireEvent.change(mainInput(), { target: { value: 'Mom ' } });
    expect(screen.getByText(WC_MESSAGES.mainLimit)).toBeTruthy();
    fireEvent.change(mainInput(), { target: { value: '' } });
    await generate();
    const [patch] = relayout.mock.calls[0] as unknown as [Partial<WordcloudConfig>];
    expect(patch.mainWords).toEqual(['FAMILY', 'Smith', 'Kids']);
  });

  it('is disabled while its own layout is computing', async () => {
    let finish: (outcome: WcRelayoutOutcome) => void = () => {};
    relayout.mockImplementationOnce(
      () =>
        new Promise<WcRelayoutOutcome>((resolve) => {
          finish = resolve;
        }),
    );
    setup();
    await generate();
    expect(generateButton()).toBeDisabled();
    await act(async () => finish(WcRelayoutOutcome.APPLIED));
    expect(generateButton()).toBeEnabled();
  });

  it('splits a pasted multi-line list (the one-line input would drop the breaks)', () => {
    setup();
    fireEvent.paste(otherInput(), { clipboardData: { getData: () => 'Mom\nDad\nKids' } });
    expect(screen.getByLabelText('Remove Mom')).toBeTruthy();
    expect(screen.getByLabelText('Remove Dad')).toBeTruthy();
    expect(otherInput().value).toBe('Kids');
  });

  it('leaves a failed layout to the Design tab notice (told once)', async () => {
    relayout.mockResolvedValueOnce(WcRelayoutOutcome.FAILED);
    setup();
    await generate();
    expect(screen.queryByText(WC_MESSAGES.layoutFailed)).toBeNull();
  });
});
