'use client';

/** Figma "connector": 12x12 ring with a 4x4 dot, marking a sub-step. */
export function StepConnector({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={`flex size-3 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${
        isActive ? 'border-(--content-neutral-strong)' : 'border-(--border-neutral-light)'
      }`}
    >
      <span
        className={`size-1 rounded-full transition-colors duration-200 ${
          isActive ? 'bg-(--content-neutral-strong)' : 'bg-(--border-neutral-light)'
        }`}
      />
    </span>
  );
}
