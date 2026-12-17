import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DatePickerForm from '../detail/DatePickerForm';
import DatePreviewField from '../preview/fields/DatePreviewField';

const option = {
  id: 'date',
  type: 'text_input',
  unmappedApiType: 'DATE_PICKER',
  label: 'Pick your date',
  origin: 'personalize',
  settings: {
    ...createOptionSettings('text_input'),
    externalSettings: { defaultValue: '2027-02-14' },
  },
} as CampaignOption;

describe('a calendar date option in Step 3', () => {
  it('shows its fixed type and the artwork date, dd/mm/yyyy', () => {
    render(
      <DatePickerForm
        option={option}
        onLabelChange={vi.fn()}
        onTypeChange={vi.fn()}
        onSettingsChange={vi.fn()}
      />,
    );
    expect(screen.getByLabelText('Option label')).toHaveValue('Pick your date');
    expect(screen.getByLabelText(/Default date/)).toHaveValue('14/02/2027');
    expect(screen.getByLabelText(/Default date/)).toHaveAttribute('readonly');
    expect(screen.getAllByText('Date picker').length).toBeGreaterThan(0);
    expect(screen.queryByText('Max. length')).toBeNull();
  });

  it('previews as a date field showing the buyer date', () => {
    render(
      <DatePreviewField
        option={option}
        value={{ text: '2031-07-04', valueId: null, upload: null }}
        isActive={false}
        onChange={vi.fn()}
      />,
    );
    const text = screen.getByRole('group', { name: 'Pick your date' }).textContent ?? '';
    expect(text).toContain('04');
    expect(text).toContain('07');
    expect(text).toContain('2031');
  });
});
