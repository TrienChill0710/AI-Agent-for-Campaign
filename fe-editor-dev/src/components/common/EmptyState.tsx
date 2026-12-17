import type { ComponentType, SVGProps } from 'react';

interface EmptyStateProps {
  /** Illustration, drawn at 148×148 as the design specifies. */
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
}

/**
 * The "nothing here yet" block: an illustration above a single line of text,
 * centred in whatever it is dropped into.
 */
export default function EmptyState({ icon: Icon, label }: EmptyStateProps) {
  return (
    <div className='flex items-center justify-center px-3 py-6'>
      <div className='flex flex-col items-center justify-center gap-2'>
        <Icon className='height-148 width-148 shrink-0' />
        <p className='m-0 text-center t16-medium text-(--content-neutral-strong)'>{label}</p>
      </div>
    </div>
  );
}
