import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ShapeUploadError } from '../shapeUploadError';
import WarpShapeUploadModal from '../WarpShapeUploadModal';

// The file itself is valid: these tests are about what a failed upload says.
vi.mock('@/utils/uploadValidation.util', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/uploadValidation.util')>()),
  validateUploadFile: async () => null,
}));

async function uploadWith(error: Error) {
  const onUpload = vi.fn().mockRejectedValue(error);
  render(<WarpShapeUploadModal isOpen onClose={vi.fn()} onUpload={onUpload} />);
  // The dialog portals out of the render container.
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  const file = new File(['<svg/>'], 'shape.svg', { type: 'image/svg+xml' });
  fireEvent.change(input, { target: { files: [file] } });
  await waitFor(() => expect(onUpload).toHaveBeenCalledWith(file));
}

describe('WarpShapeUploadModal upload failure', () => {
  it('shows the message of a ShapeUploadError as is', async () => {
    await uploadWith(new ShapeUploadError('No shape found in this file.'));
    expect(await screen.findByText('No shape found in this file.')).toBeTruthy();
  });

  it('keeps the generic message for any other error (Text Wrap)', async () => {
    await uploadWith(new Error('canvas tainted'));
    expect(await screen.findByText('Something went wrong. Please try again.')).toBeTruthy();
    expect(screen.queryByText('canvas tainted')).toBeNull();
  });
});
