'use client';

interface CustomerInfoProps {
  name: string;
  email: string;
  orderedAt: string;
  phone?: string;
  address?: string;
}

export default function CustomerInfo({
  name,
  phone,
  email,
  address,
  orderedAt,
}: CustomerInfoProps) {
  return (
    <aside className='w-57 shrink-0'>
      <h4 className='text-base font-semibold mb-4 text-(--content-neutral-strong)'>Customer</h4>
      <div className='flex flex-col gap-2 text-sm text-(--content-neutral-medium)'>
        <span>{name}</span>
        {phone && <span>{phone}</span>}
        <span>{email}</span>
        {address && <span className='whitespace-pre-line'>{address}</span>}
      </div>
      <div className='text-sm text-(--content-neutral-medium) border-t border-(--border-neutral-light) mt-4 pt-4'>
        Ordered at {orderedAt}
      </div>
    </aside>
  );
}
