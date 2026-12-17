import NoResult from '@/assets/images/common/no-result.svg';

export default function SearchNoResult({ text }: { text?: string }) {
  return (
    <div className='flex w-full flex-col items-center gap-2'>
      <div className='flex height-88 width-88 items-center justify-center'>
        <NoResult
          className='height-88 width-88 shrink-0'
          viewBox='0 0 148 170'
          preserveAspectRatio='xMidYMid meet'
        />
      </div>
      <p className='m-0 text-center t12-medium text-(--content-neutral-strong)'>
        {text || 'No result found'}
      </p>
    </div>
  );
}
