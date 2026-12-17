import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { JsonObject } from '@makeit-pod/core/artwork/plugin/runtime/json';
import type { PropsSchema } from '@makeit-pod/core/artwork/plugin/runtime/propsSchema';
import { describe, expect, it, vi } from 'vitest';
import PropsSchemaForm from '../PropsSchemaForm';

vi.mock('../roleFields', () => ({
  ColorRoleField: ({ label, value }: { label: string; value: string }) => (
    <div data-testid='color-field'>{`${label}:${value}`}</div>
  ),
  FontRoleField: ({ label, value }: { label: string; value: string }) => (
    <div data-testid='font-field'>{`${label}:${value}`}</div>
  ),
  PatternRoleField: ({ label }: { label: string }) => (
    <div data-testid='pattern-field'>{label}</div>
  ),
  ArtworkAssetRoleField: ({ label }: { label: string }) => (
    <div data-testid='asset-field'>{label}</div>
  ),
}));

const schema: PropsSchema = {
  type: 'object',
  required: ['label'],
  properties: {
    label: { type: 'string', maxLength: 10, title: 'Label', description: 'Shown in the middle' },
    shape: { type: 'string', enum: ['circle', 'square'], title: 'Shape' },
    rings: { type: 'integer', minimum: 1, maximum: 5, title: 'Rings' },
    bold: { type: 'boolean', title: 'Bold' },
    ink: { type: 'string', 'x-makeit': 'color', title: 'Ink' },
    font: { type: 'string', 'x-makeit': 'fontFamily', title: 'Font' },
    background: { type: 'string', 'x-makeit': 'patternImage', title: 'Background' },
    logo: { type: 'integer', 'x-makeit': 'artworkAsset', title: 'Logo' },
    dates: { type: 'array', items: { type: 'string' }, title: 'Dates' },
    frame: {
      type: 'object',
      title: 'Frame',
      properties: { width: { type: 'number', title: 'Frame width' } },
    },
  },
};

const value: JsonObject = {
  label: 'Hello',
  shape: 'circle',
  rings: 2,
  bold: false,
  ink: '#112233',
  font: 'Inter',
  background: '',
  logo: 0,
  dates: ['a', 'b'],
  frame: { width: 4 },
};

function setup(onChange = vi.fn(() => null as string | null)) {
  render(<PropsSchemaForm schema={schema} value={value} onChange={onChange} />);
  return onChange;
}

describe('PropsSchemaForm', () => {
  it('builds a field per property, labelled by its title', () => {
    setup();
    expect(screen.getByRole('textbox', { name: 'Label' })).toHaveValue('Hello');
    expect(screen.getByText('Shown in the middle')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Bold' })).not.toBeChecked();
    expect(screen.getByRole('textbox', { name: 'Rings' })).toHaveValue('2');
    expect(screen.getByTestId('color-field')).toHaveTextContent('Ink:#112233');
    expect(screen.getByTestId('font-field')).toHaveTextContent('Font:Inter');
    expect(screen.getByTestId('pattern-field')).toHaveTextContent('Background');
    expect(screen.getByTestId('asset-field')).toHaveTextContent('Logo');
    expect(screen.getByRole('textbox', { name: 'Frame width' })).toHaveValue('4');
  });

  it('sends the whole props with the edited string', async () => {
    const onChange = setup();
    const field = screen.getByRole('textbox', { name: 'Label' });
    await userEvent.type(field, '!');
    expect(onChange).toHaveBeenLastCalledWith({ ...value, label: 'Hello!' });
  });

  it('commits a number on Enter, and edits a nested field in place', async () => {
    const onChange = setup();
    const width = screen.getByRole('textbox', { name: 'Frame width' });
    await userEvent.clear(width);
    await userEvent.type(width, '7{Enter}');
    expect(onChange).toHaveBeenLastCalledWith({ ...value, frame: { width: 7 } });
  });

  it('refuses a number outside its bounds without sending it', async () => {
    const onChange = setup();
    const rings = screen.getByRole('textbox', { name: 'Rings' });
    await userEvent.clear(rings);
    await userEvent.type(rings, '9{Enter}');
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Between 1 and 5')).toBeInTheDocument();
  });

  it('toggles a boolean', async () => {
    const onChange = setup();
    await userEvent.click(screen.getByRole('switch', { name: 'Bold' }));
    expect(onChange).toHaveBeenLastCalledWith({ ...value, bold: true });
  });

  it('shows the error the edit was refused with', () => {
    const onChange = vi.fn(() => 'props do not match: label is too long');
    setup(onChange);
    fireEvent.change(screen.getByRole('textbox', { name: 'Label' }), {
      target: { value: 'Hello there' },
    });
    expect(screen.getByText('props do not match: label is too long')).toBeInTheDocument();
  });

  it('shows an array read-only', () => {
    setup();
    expect(screen.getByText('Dates')).toBeInTheDocument();
    expect(screen.getByText('2 items')).toBeInTheDocument();
  });

  it('renders titles and values from the plugin as text, never as HTML', () => {
    const hostile: PropsSchema = {
      type: 'object',
      properties: { note: { type: 'string', title: '<img src=x onerror=alert(1)>' } },
    };
    const { container } = render(
      <PropsSchemaForm schema={hostile} value={{ note: '<b>bold</b>' }} onChange={() => null} />,
    );
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('b')).toBeNull();
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue('<b>bold</b>');
  });
});
