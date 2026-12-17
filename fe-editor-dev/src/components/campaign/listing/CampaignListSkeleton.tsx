import { CAMPAIGN_ROW_CELL } from './CampaignTableRow';

interface CampaignListSkeletonProps {
  count?: number;
}

const BAR = 'rounded-md bg-(--background-neutral-medium)';

export default function CampaignListSkeleton({ count = 8 }: CampaignListSkeletonProps) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <tr key={index} className='animate-pulse border-b border-(--border-neutral-light)'>
          <td className='py-4 pr-2 pl-4'>
            <div className='size-10 rounded-lg bg-(--background-neutral-medium)' />
          </td>
          <td className='py-4 pr-3 pl-2'>
            <div className={`${BAR} h-3.5 w-3/5`} />
          </td>
          <td className={CAMPAIGN_ROW_CELL}>
            <div className={`${BAR} h-6 w-16 rounded-full`} />
          </td>
          <td className={CAMPAIGN_ROW_CELL}>
            <div className={`${BAR} h-3.5 w-20`} />
          </td>
          <td className={CAMPAIGN_ROW_CELL}>
            <div className={`${BAR} h-3.5 w-32`} />
          </td>
          <td className='px-6 py-4'>
            <div className='size-6 rounded-full bg-(--background-neutral-medium)' />
          </td>
        </tr>
      ))}
    </>
  );
}
