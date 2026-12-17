interface FullscreenLoaderProps {
  /** Text shown under the spinner. */
  label?: string;
}

/**
 * Centered, full-viewport loading state. Use as the `loading` fallback for
 * route-level `next/dynamic` boundaries (lazy editors, demos) so the page shows
 * a consistent spinner while the chunk loads.
 */
export default function FullscreenLoader({ label = 'Loading...' }: FullscreenLoaderProps) {
  return (
    <div className='fixed inset-0 flex items-center justify-center overflow-hidden bg-(--background-common-canvas)'>
      <div className='flex flex-col items-center gap-3'>
        <div className='h-9 w-9 animate-spin rounded-full border-4 border-(--background-neutral-medium) border-t-(--background-primary-default)' />
        <p className='text-sm text-(--content-neutral-medium)'>{label}</p>
      </div>
    </div>
  );
}
