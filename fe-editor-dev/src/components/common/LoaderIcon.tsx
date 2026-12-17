import Image from 'next/image';
import { UploadStatus } from '@/enums/global.enum';

interface LoaderIconProps {
  status?: UploadStatus;
}

export const LoaderIcon = ({ status = UploadStatus.LOADING }: LoaderIconProps) => {
  switch (status) {
    case UploadStatus.SUCCESS:
      return (
        <Image
          src='/icons/circle-success.svg'
          alt='circle-success'
          width={16}
          height={16}
          className='w-4 h-4'
        />
      );
    case UploadStatus.ERROR:
      return (
        <Image
          src='/icons/circle-error.svg'
          alt='circle-error'
          width={16}
          height={16}
          className='w-4 h-4'
        />
      );
    // case UploadStatus.LOADING:
    default:
      return (
        <span className='block w-4 h-4 rounded-full border-2 border-(--border-neutral-medium) border-y-(--content-neutral-strong) border-r-(--content-neutral-strong) animate-spin' />
      );
  }
};
