import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { PREVIEW_PLACEHOLDER } from '@/constants/campaign.constants';
import type { ArtworkPreviewPage } from '@/hooks/campaign/useArtworkPreviewSources';
import { createDefaultArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/defaults';
import { listDesignElementSources } from '@/lib/personalization/designElements';
import OptionPreviewItem from '../OptionPreviewItem';
import { OptionSourcesProvider } from '../OptionSources';

const wordsearchLayer = createDefaultArtworkWordsearchLayer({
  id: '249',
  x: 0,
  y: 0,
  zCoordinate: 1,
});

const board: ArtworkLayoutItem = {
  id: 'board-1',
  name: 'Board',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 400,
  height: 400,
  zCoordinate: 1,
  hidden: false,
  locked: false,
  background: { ...DEFAULT_LAYOUT_BACKGROUND },
  layers: [wordsearchLayer],
};

const page: ArtworkPreviewPage = {
  id: 276,
  name: 'Page 4',
  sortOrder: 0,
  boards: [board],
  sources: listDesignElementSources([board], () => null),
  previewBoard: board,
};

const option = (patch: Partial<CampaignOption> = {}): CampaignOption => ({
  id: 'set-1',
  type: 'text_input',
  label: 'Word Search',
  origin: 'default',
  sourceElementId: '249',
  sourceBinding: { kind: 'ARTWORK_LAYER', artworkId: 150, facet: 'BASELINE' },
  settings: createOptionSettings('text_input'),
  ...patch,
});

const withSources = ({ children }: { children: ReactNode }) => (
  <OptionSourcesProvider pages={[page]}>{children}</OptionSourcesProvider>
);

const renderItem = (item: CampaignOption, wrapper?: typeof withSources) =>
  render(
    <OptionPreviewItem
      option={item}
      value={{ text: '', valueId: null, upload: null }}
      onChange={vi.fn()}
    />,
    { wrapper },
  );

const input = () => screen.getByLabelText('Word Search') as HTMLInputElement;

describe('OptionPreviewItem', () => {
  it('gives an option the field of the input its source layer declares (a word list)', () => {
    renderItem(option(), withSources);
    fireEvent.change(input(), { target: { value: 'Family' } });
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(screen.getByRole('button', { name: 'Remove Family' })).toBeTruthy();
  });

  it('hands the field its source layer, which it checks the words against', async () => {
    render(
      <OptionPreviewItem
        option={option()}
        value={{ text: 'Supercalifragilistic', valueId: null, upload: null }}
        onChange={vi.fn()}
      />,
      { wrapper: withSources },
    );
    expect(await screen.findByText('Too long for this grid: Supercalifragilistic')).toBeTruthy();
  });

  it('keeps the field of the option type when the source is not in the pages', () => {
    renderItem(option());
    expect(input().placeholder).toBe(PREVIEW_PLACEHOLDER);
  });

  it('keeps the field of the option type for a custom option', () => {
    renderItem(option({ origin: 'custom' }), withSources);
    expect(input().placeholder).toBe(PREVIEW_PLACEHOLDER);
  });

  it('gives a star map search option a day and a place, not a text box', () => {
    renderItem(option({ label: 'Date & Location', unmappedApiType: 'STAR_MAP_SEARCH' }));
    expect(screen.getByRole('button', { name: 'Date' })).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Location' })).toBeTruthy();
    expect(screen.queryByLabelText('Date & Location')).toBeNull();
  });
});
