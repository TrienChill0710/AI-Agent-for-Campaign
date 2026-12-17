import type { HiddenFileInputsProps } from '@/interfaces/fileUpload.interface';
import { ACCEPTED_IMAGE_INPUT } from '@/constants/format.constant';

export default function HiddenFileInputs({
  imageInputRef,
  folderInputRef,
  handleFileChange,
  accept = ACCEPTED_IMAGE_INPUT,
}: HiddenFileInputsProps) {
  return (
    <>
      <input
        ref={imageInputRef as React.RefObject<HTMLInputElement>}
        type='file'
        accept={accept}
        multiple
        className='hidden'
        onChange={handleFileChange}
      />
      <input
        ref={folderInputRef as React.RefObject<HTMLInputElement>}
        type='file'
        accept={accept}
        multiple
        className='hidden'
        onChange={handleFileChange}
        {...({
          webkitdirectory: '',
          directory: '',
        } as React.InputHTMLAttributes<HTMLInputElement>)}
      />
    </>
  );
}
