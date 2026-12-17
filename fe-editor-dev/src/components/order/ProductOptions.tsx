'use client';

export interface ProductOption {
  label: string;
  value: string;
}

interface ProductOptionsProps {
  options: ProductOption[];
}

export default function ProductOptions({ options }: ProductOptionsProps) {
  return (
    <div className='grid grid-cols-(--grid-cols-2-fr) gap-y-3 gap-x-6 text-sm'>
      {options.map((option, index) => (
        <div key={index} className='contents'>
          <div className='text-(--content-neutral-medium)'>{option.label}</div>
          <div className='font-medium text-(--content-neutral-strong)'>{option.value}</div>
        </div>
      ))}
    </div>
  );
}
