import { useEffect, useState } from 'react';

export type UploadFileStatus = 'pending' | 'uploading' | 'success' | 'error' | 'cancelled';

export interface UploadFile {
  id: string;
  name: string;
  status: UploadFileStatus;
  progress?: number;
  error?: string;
  file?: File;
  reason?: string;
  destination?: string;
  collectionId?: number;
}

interface UploadFileListProps {
  files: UploadFile[];
  onClose?: () => void;
  title?: string;
  className?: string;
}

export default function UploadFileList({
  files,
  onClose,
  title,
  className = 'bottom-0 right-0',
}: UploadFileListProps) {
  const totalCount = files.length;

  if (files.length === 0) return null;

  return (
    <div
      className={`absolute ${className} w-66 bg-(--background-common-surface) rounded-(--radius-14) border border-(--border-neutral-light) shadow-(--effect-elevation-bottom-100) z-50`}
    >
      {/* Header */}
      <div className='flex items-center justify-between px-4 py-3 border-b border-(--border-neutral-light)'>
        <span className='text-sm font-semibold text-(--content-neutral-strong)'>
          {title ?? `Upload ${totalCount} cliparts`}
        </span>
        <button
          type='button'
          onClick={onClose}
          className='w-6 h-6 flex items-center justify-center rounded-full hover:bg-(--background-neutral-light) transition-colors cursor-pointer'
        >
          <svg
            width='16'
            height='16'
            viewBox='0 0 16 16'
            fill='none'
            xmlns='http://www.w3.org/2000/svg'
          >
            <path
              fillRule='evenodd'
              clipRule='evenodd'
              d='M3.52729 3.52864C3.78764 3.26829 4.20975 3.26829 4.4701 3.52864L7.9987 7.05723L11.5273 3.52864C11.7876 3.26829 12.2098 3.26829 12.4701 3.52864C12.7305 3.78899 12.7305 4.2111 12.4701 4.47145L8.94151 8.00004L12.4701 11.5286C12.7305 11.789 12.7305 12.2111 12.4701 12.4714C12.2098 12.7318 11.7876 12.7318 11.5273 12.4714L7.9987 8.94285L4.4701 12.4714C4.20975 12.7318 3.78764 12.7318 3.52729 12.4714C3.26694 12.2111 3.26694 11.789 3.52729 11.5286L7.05589 8.00004L3.52729 4.47145C3.26694 4.2111 3.26694 3.78899 3.52729 3.52864Z'
              className='fill-(--content-neutral-strong)'
            />
          </svg>
        </button>
      </div>

      {/* File list */}
      <div className='flex flex-col gap-4 px-4 py-3 max-h-50 overflow-y-auto'>
        {files.map((file) => (
          <UploadRow key={file.id} file={file} />
        ))}
      </div>
    </div>
  );
}

function UploadRow({ file }: { file: UploadFile }) {
  return (
    <div className='flex items-center gap-4'>
      <span className='flex-1 text-sm text-(--content-neutral-medium) truncate'>{file.name}</span>
      <StatusIcon status={file.status} />
    </div>
  );
}

function StatusIcon({ status }: { status: UploadFileStatus }) {
  if (status === 'uploading' || status === 'pending') {
    return <LoaderIcon />;
  }

  if (status === 'success') {
    return (
      <svg
        width='16'
        height='16'
        viewBox='0 0 16 16'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
      >
        <path
          d='M13.3334 4L6.00002 11.3333L2.66669 8'
          className='stroke-(--content-success-default)'
          strokeWidth='2'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
      </svg>
    );
  }

  if (status === 'error') {
    return (
      <svg
        width='16'
        height='16'
        viewBox='0 0 16 16'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
      >
        <path
          d='M12 4L4 12M4 4L12 12'
          className='stroke-(--content-danger-default)'
          strokeWidth='2'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
      </svg>
    );
  }

  return null;
}

function LoaderIcon() {
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setRotation((prev) => (prev + 30) % 360);
    }, 100);
    return () => clearInterval(interval);
  }, []);

  return (
    <svg
      width='16'
      height='16'
      viewBox='0 0 16 16'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      <path
        d='M8 1.33334V4.00001M8 12V14.6667M3.28669 3.28668L5.17335 5.17334M10.8267 10.8267L12.7133 12.7133M1.33334 8H4.00001M12 8H14.6667M3.28669 12.7133L5.17335 10.8267M10.8267 5.17334L12.7133 3.28668'
        className='stroke-(--content-neutral-medium)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}
