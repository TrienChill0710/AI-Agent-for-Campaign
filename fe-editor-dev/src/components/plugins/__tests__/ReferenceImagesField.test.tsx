import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

const validation = vi.hoisted(() => ({ release: () => {} }));
vi.mock('@/utils/uploadValidation.util', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/uploadValidation.util')>()),
  // Held until the test releases it, as a slow file read would be.
  validateUploadFile: () =>
    new Promise((resolve) => {
      validation.release = () => resolve(null);
    }),
}));

const { default: ReferenceImagesField } = await import('../ReferenceImagesField');

describe('ReferenceImagesField', () => {
  it('locks the list while new picks are checked, so a removed image cannot come back', async () => {
    const user = userEvent.setup();
    const kept = new File(['a'], 'kept.png');
    const added = new File(['b'], 'added.png');
    const onChange = vi.fn();
    render(<ReferenceImagesField files={[kept]} onChange={onChange} />);

    await user.upload(screen.getByLabelText('Reference images'), added);

    expect(screen.getByRole('button', { name: 'Remove kept.png' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add images' })).toBeDisabled();
    validation.release();
    await waitFor(() => expect(onChange).toHaveBeenCalledWith([kept, added]));
    expect(screen.getByRole('button', { name: 'Remove kept.png' })).toBeEnabled();
  });
});
