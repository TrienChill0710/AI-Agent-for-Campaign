'use client';
import { HAT, POPOVER_LAYER } from '@/constants/homeWorkflow.constant';

/** One accessory slot in the "Select turban" popover. */
export function HatHotspot({
  index,
  isActive,
  onSelect,
}: {
  index: number;
  isActive: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type='button'
      onClick={onSelect}
      aria-label={`Select accessory option ${index + 1}`}
      style={{
        left: `${((HAT.x - POPOVER_LAYER.x + index * HAT.gap) / POPOVER_LAYER.w) * 100}%`,
        top: `${((HAT.y - POPOVER_LAYER.y) / POPOVER_LAYER.h) * 100}%`,
        width: `${(HAT.size / POPOVER_LAYER.w) * 100}%`,
        height: `${(HAT.size / POPOVER_LAYER.h) * 100}%`,
      }}
      className={`absolute cursor-pointer rounded-lg transition-all duration-150 ${
        isActive
          ? 'shadow-xs ring-1 ring-(--content-primary-default)'
          : 'hover:bg-(--background-common-surface)/40'
      }`}
    />
  );
}

/** Storefront product page behind the popover. */
