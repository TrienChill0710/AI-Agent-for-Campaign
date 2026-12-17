import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PersonalizeTab from '@/components/artwork/editor/panels/text/personalize/PersonalizeTab';

const state = vi.hoisted(() => ({
  config: undefined as Record<string, unknown> | undefined,
  updateConfig: vi.fn(),
}));

vi.mock('@/hooks/artwork/editor/useSelectedArtworkTextLayer', () => ({
  useSelectedArtworkTextLayer: () => ({
    selectedLayoutId: 'board-1',
    selectedTextLayer: { id: 'txt', type: 'TEXT', config: state.config },
  }),
}));
vi.mock('@/hooks/artwork/editor/useLayerConfigUpdater', () => ({
  useLayerConfigUpdater: () => state.updateConfig,
}));

const choices = vi.hoisted(() => ({
  font: [{ id: 1, name: 'Christmas fonts' }],
  color: [
    { id: 1, name: 'Gay color' },
    { id: 2, name: 'Straight color' },
  ],
  pattern: [{ id: 1, name: 'Áo nữ' }],
}));

vi.mock('@/components/artwork/editor/panels/text/personalize/usePersonalizeTextChoices', () => ({
  usePersonalizeTextChoices: (option: 'font' | 'color' | 'pattern') => ({
    hasSource: true,
    isLoading: false,
    choices: choices[option].map((choice) => ({
      ...choice,
      collection: { id: choice.id, libraryId: 9 },
      thumbnail: null,
    })),
  }),
}));

vi.mock('@/components/artwork/editor/panels/shared/personalize/PersonalizeCollectionCard', () => ({
  default: ({
    name,
    isSelected,
    onToggle,
  }: {
    name: string;
    isSelected: boolean;
    onToggle: () => void;
  }) => <input type='checkbox' aria-label={name} checked={isSelected} onChange={onToggle} />,
}));

vi.mock('@/components/artwork/editor/panels/text/personalize/FontCollectionItemsDropdown', () => ({
  default: () => null,
}));

vi.mock('@/components/system/TooltipText/TooltipText', () => ({
  default: ({ text }: { text: string }) => <span>{text}</span>,
}));

const ALL_ON = {
  allowPersonalize: true,
  personalizeFontFamily: true,
  personalizeTextColor: true,
  personalizeTextPattern: true,
};

function renderWith(config: Record<string, unknown>) {
  state.config = config;
  return render(<PersonalizeTab />);
}

describe('PersonalizeTab', () => {
  beforeEach(() => state.updateConfig.mockClear());

  it('shows only the toggles while no option is on', () => {
    renderWith({ allowPersonalize: true });

    expect(screen.queryByRole('switch', { name: 'Personalize text' })).not.toBeInTheDocument();
    for (const label of ['Text content', 'Font', 'Text color', 'Text pattern']) {
      expect(screen.getByRole('switch', { name: label })).not.toBeChecked();
    }
    expect(screen.queryByText("Buyer's font choices")).not.toBeInTheDocument();
  });

  it('lists the buyer choices of each option that is on', () => {
    renderWith(ALL_ON);

    expect(screen.getByText("Buyer's font choices")).toBeInTheDocument();
    expect(screen.getByText("Buyer's color choices")).toBeInTheDocument();
    expect(screen.getByText("Buyer's pattern choices")).toBeInTheDocument();
    expect(screen.getByLabelText('Gay color')).not.toBeChecked();
  });

  it('turns an option on through its own config flag', () => {
    renderWith({ allowPersonalize: true });

    fireEvent.click(screen.getByRole('switch', { name: 'Text pattern' }));

    expect(state.updateConfig).toHaveBeenCalledWith({ personalizeTextPattern: true });
  });

  it('lets the buyer type the text through its own switch', () => {
    renderWith({ allowPersonalize: true });

    fireEvent.click(screen.getByRole('switch', { name: 'Text content' }));

    expect(state.updateConfig).toHaveBeenCalledWith({ personalizeTextContent: true });
  });

  it('shows the text switch on for a layer that already lets the buyer type', () => {
    renderWith({ personalizeTextContent: true });

    expect(screen.getByRole('switch', { name: 'Text content' })).toBeChecked();
  });

  it('records the collections a buyer may pick', () => {
    renderWith({ ...ALL_ON, personalizeTextColorCollections: [2] });

    expect(screen.getByLabelText('Straight color')).toBeChecked();
    fireEvent.click(screen.getByLabelText('Gay color'));

    expect(state.updateConfig).toHaveBeenCalledWith({ personalizeTextColorCollections: [2, 1] });
  });

  it('keeps the options usable on a layer saved with personalize off', () => {
    renderWith({ ...ALL_ON, allowPersonalize: false });

    expect(screen.getByRole('switch', { name: 'Font' })).not.toBeDisabled();
    expect(screen.getByText("Buyer's font choices")).toBeInTheDocument();
  });
});
