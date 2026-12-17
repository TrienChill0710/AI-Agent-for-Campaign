'use client';

import { useEffect, useState } from 'react';

const FLASH_MS = 1600;

export type FlashItems = ReturnType<typeof useFlashItems>;

export function useFlashItems() {
  const [ids, setIds] = useState<number[]>([]);

  useEffect(() => {
    if (!ids.length) return;
    const timer = setTimeout(() => setIds([]), FLASH_MS);
    return () => clearTimeout(timer);
  }, [ids]);

  return {
    flash: setIds,
    isFlashing: (id: number) => ids.includes(id),
    isFirst: (id: number) => ids[0] === id,
  };
}
