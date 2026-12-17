import Image from 'next/image';
import { FileStatusRow } from './FileStatusRow';
import { UploadStatus } from '@/enums/global.enum';

interface StatusUploadModalProps {
  onClose: () => void;
}

export default function StatusUploadModal({ onClose }: StatusUploadModalProps) {
  const mockFiles = [
    { name: 'Vàng 1.png', status: UploadStatus.LOADING },
    { name: 'Vàng 2.png', status: UploadStatus.LOADING },
    { name: 'Vàng 3.png', status: UploadStatus.SUCCESS },
    { name: 'Vàng 4.png', status: UploadStatus.ERROR },
    { name: 'Vàng 5.png', status: UploadStatus.ERROR },
  ];

  return (
    <div className='bg-(--background-common-surface) border border-(--border-neutral-light) rounded-(--radius-14) shadow-(--shadow-status-modal) flex flex-col overflow-hidden absolute bottom-3 right-3 max-w-(--max-height-status-modal)'>
      <div className='flex items-center justify-between border-b border-(--border-neutral-light) p-2.75 w-full'>
        <p className='t14-semibold! leading-5 text-(--content-neutral-strong) w-full'>
          Upload 10 cliparts
        </p>
        <div className='cursor-pointer' onClick={onClose}>
          <Image src='/icons/close.svg' alt='Close' width={16} height={16} />
        </div>
      </div>
      <div className='custom-scrollbar flex flex-col gap-4 px-4 py-3 w-full overflow-y-auto overflow-x-hidden h-38 relative'>
        {mockFiles.map((file, index) => (
          <FileStatusRow key={index} content={file.name} state={file.status} />
        ))}
      </div>
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: var(--border-neutral-light);
          border-radius: 10px;
          min-height: 37px;
        }
      `}</style>
    </div>
  );
}
