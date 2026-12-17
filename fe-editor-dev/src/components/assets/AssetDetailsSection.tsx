'use client';

export interface AssetDetailRow {
  label: string;
  value: string | number | undefined;
}

function DetailRow({ label, value }: AssetDetailRow) {
  return (
    <div className='flex items-center justify-between t12-regular'>
      <span className='font-normal text-(--content-neutral-medium)'>{label}</span>
      <span className='font-medium text-(--content-neutral-strong)'>{value || '-'}</span>
    </div>
  );
}

export default function AssetDetailsSection({ details }: { details: AssetDetailRow[] }) {
  return (
    <div className='px-5'>
      <span className='block t12-semibold leading-4 text-(--content-neutral-strong)'>Details</span>
      <div className='flex flex-col gap-2 mt-3'>
        {details.map((detail) => (
          <DetailRow key={detail.label} {...detail} />
        ))}
      </div>
    </div>
  );
}
