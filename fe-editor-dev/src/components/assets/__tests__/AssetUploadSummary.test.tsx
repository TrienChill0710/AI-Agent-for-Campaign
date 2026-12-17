import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AssetUploadSummary, {
  summaryRows,
  summaryTitle,
} from '@/components/assets/AssetUploadSummary';
import type { UploadFile, UploadFileStatus } from '@/components/upload/UploadFileList';

const row = (id: string, status: UploadFileStatus, file?: File): UploadFile => ({
  id,
  name: id,
  status,
  file,
});

const inFolder = (folder: string, name: string) => {
  const file = new File(['x'], name, { type: 'image/png' });
  Object.defineProperty(file, 'webkitRelativePath', { value: `${folder}/${name}` });
  return file;
};

describe('summaryTitle', () => {
  it('counts only the items still uploading', () => {
    expect(summaryTitle(summaryRows([row('a', 'uploading'), row('b', 'uploading')]))).toBe(
      'Upload 2 items',
    );
    expect(summaryTitle(summaryRows([row('a', 'uploading'), row('b', 'success')]))).toBe(
      'Upload 1 item',
    );
  });

  it('leaves cancelled items out of the count', () => {
    expect(summaryTitle(summaryRows([row('a', 'cancelled'), row('b', 'uploading')]))).toBe(
      'Upload 1 item',
    );
  });

  it('reports a finished upload', () => {
    expect(summaryTitle(summaryRows([row('a', 'success')]))).toBe('1 upload complete');
    expect(summaryTitle(summaryRows([row('a', 'error'), row('b', 'error')]))).toBe(
      '2 uploads failed',
    );
    expect(summaryTitle(summaryRows([row('a', 'error')]))).toBe('1 upload failed');
    expect(summaryTitle(summaryRows([row('a', 'success'), row('b', 'error')]))).toBe(
      '1 completed, 1 failed',
    );
  });
});

describe('summaryRows', () => {
  it('folds the files of a picked folder into one row', () => {
    const rows = summaryRows([
      row('a', 'success', inFolder('Spooky', 'a.png')),
      row('b', 'uploading', inFolder('Spooky', 'b.png')),
      row('c', 'success'),
    ]);

    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      name: 'Spooky',
      folderCount: 2,
      status: 'uploading',
      fileIds: ['a', 'b'],
    });
  });
});

describe('AssetUploadSummary', () => {
  it('shows where each file went', () => {
    render(
      <AssetUploadSummary
        files={[row('Bat', 'success')]}
        destination='Spooky Icons'
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('1 upload complete')).toBeInTheDocument();
    expect(screen.getByText('Spooky Icons')).toBeInTheDocument();
    expect(screen.getByText(/Uploaded to/)).toBeInTheDocument();
  });

  it('shows why a file failed instead of the destination', () => {
    render(
      <AssetUploadSummary files={[row('Bat', 'error')]} destination='Spooky' onClose={vi.fn()} />,
    );

    expect(screen.getByText('Unable to upload')).toBeInTheDocument();
    expect(screen.queryByText('Spooky')).not.toBeInTheDocument();
  });

  it('shows the reason a file was refused', () => {
    render(
      <AssetUploadSummary
        files={[{ ...row('Bat', 'error'), reason: 'Unsupported file format' }]}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('Unsupported file format')).toBeInTheDocument();
  });

  it('prefers the collection each file lands in', () => {
    render(
      <AssetUploadSummary
        files={[{ ...row('Bat', 'success'), destination: 'Untitled collection' }]}
        destination='Library'
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('Untitled collection')).toBeInTheDocument();
    expect(screen.queryByText('Library')).not.toBeInTheDocument();
  });

  it('cancels one uploading file', () => {
    const onCancel = vi.fn();
    render(
      <AssetUploadSummary
        files={[row('Bat', 'uploading')]}
        onClose={vi.fn()}
        onCancel={onCancel}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel Bat' }));

    expect(onCancel).toHaveBeenCalledWith(['Bat']);
  });

  it('marks a cancelled file', () => {
    render(
      <AssetUploadSummary
        files={[row('Bat', 'cancelled'), row('Cat', 'uploading')]}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('Cancel')).toBeInTheDocument();
  });

  it('collapses the list', () => {
    render(<AssetUploadSummary files={[row('Bat', 'success')]} onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Collapse uploads' }));

    expect(screen.queryByText('Bat')).not.toBeInTheDocument();
    expect(screen.getByText('1 upload complete')).toBeInTheDocument();
  });

  it('closes at once when nothing is uploading', () => {
    const onClose = vi.fn();
    render(<AssetUploadSummary files={[row('Bat', 'success')]} onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalled();
  });

  it('asks before closing while files are uploading', async () => {
    const onClose = vi.fn();
    render(<AssetUploadSummary files={[row('Bat', 'uploading')]} onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(await screen.findByText('Cancel all uploads?')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Continue uploads' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });
});
