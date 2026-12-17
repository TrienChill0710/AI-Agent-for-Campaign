'use client';

import { useCallback, useMemo, useState } from 'react';

type CardId = number | string;

export function useCardRenames<T extends { id: CardId; name: string }>(items: T[]) {
  const [renames, setRenames] = useState<Record<string, string>>({});

  const rename = useCallback((id: CardId, name: string) => {
    setRenames((current) => ({ ...current, [String(id)]: name }));
  }, []);

  const renamed = useMemo(
    () =>
      items.map((item) => {
        const next = renames[String(item.id)];
        return next ? { ...item, name: next } : item;
      }),
    [items, renames],
  );

  return { items: renamed, rename };
}
