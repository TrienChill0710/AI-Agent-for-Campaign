import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import AssetInfoPanel from '@/components/assets/AssetInfoPanel';

vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

function renderPanel(overrides: Partial<Parameters<typeof AssetInfoPanel>[0]> = {}) {
  const props = {
    name: 'Leaves',
    onNameChange: vi.fn(),
    nameErrorLabel: 'Please type your collection name',
    details: [{ label: 'Items', value: 3 }],
    deleteLabel: 'Delete collection',
    onDelete: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  };
  render(<AssetInfoPanel {...props} />);
  return props;
}

describe('AssetInfoPanel', () => {
  it('gives its name field an accessible name', () => {
    renderPanel();

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Leaves');
  });

  it('marks an empty name invalid and announces why', () => {
    renderPanel({ name: '' });
    const field = screen.getByRole('textbox', { name: 'Name' });

    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription('Please type your collection name');
  });

  it('closes from its close button', async () => {
    const { onClose } = renderPanel();

    await userEvent.click(screen.getByRole('button', { name: 'Close details' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('deletes from its delete action', async () => {
    const { onDelete } = renderPanel();

    await userEvent.click(screen.getByRole('button', { name: 'Delete collection' }));

    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});
