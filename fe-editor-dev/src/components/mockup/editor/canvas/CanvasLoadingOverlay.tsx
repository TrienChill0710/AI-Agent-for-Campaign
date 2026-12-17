interface CanvasLoadingOverlayProps {
  visible: boolean;
}

export function CanvasLoadingOverlay({ visible }: CanvasLoadingOverlayProps) {
  if (!visible) return null;

  return (
    <div className='absolute inset-0 z-20 flex items-center justify-center rounded-lg bg-(--background-common-canvas)'>
      <div className='flex flex-col items-center gap-3'>
        <div className='h-8 w-8 animate-spin rounded-full border-4 border-(--border-neutral-medium) border-t-transparent' />
        <p className='text-xs font-medium text-(--content-neutral-medium)'>Loading mockup...</p>
      </div>
    </div>
  );
}
