interface OptionSkeletonCardProps {
  barClass: string;
}

export default function OptionSkeletonCard({ barClass }: OptionSkeletonCardProps) {
  return (
    <div className='w-full shrink-0 rounded-2xl border border-(--border-neutral-medium) p-4'>
      <div className='flex flex-col gap-5'>
        <div className={`h-5 w-30.75 rounded-xl ${barClass}`} />
        <div className={`h-16 w-full rounded-xl ${barClass}`} />
      </div>
    </div>
  );
}
