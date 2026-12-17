import { UploadStatus } from '@/enums/global.enum';
import { LoaderIcon } from '../common/LoaderIcon';

interface FileStatusRowProps {
  className?: string;
  content?: string;
  state?: UploadStatus;
}

export const FileStatusRow = ({
  className = '',
  content = 'Vàng 1.png',
  state = UploadStatus.LOADING,
}: FileStatusRowProps) => {
  const iconStatus = state || UploadStatus.LOADING;

  return (
    <div className={`flex gap-4 items-center w-54.5 ${className}`}>
      <p className='grow text-sm font-normal leading-5 text-(--content-neutral-medium)'>
        {content}
      </p>
      <div className='relative w-4 h-4 flex items-center justify-center'>
        <LoaderIcon status={iconStatus} />
      </div>
    </div>
  );
};
