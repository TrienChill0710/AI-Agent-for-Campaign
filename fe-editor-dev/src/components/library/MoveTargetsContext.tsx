'use client';

import { createContext, useContext } from 'react';

export interface MoveTargetsSource {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  onSearch: (text: string) => void;
}

const MoveTargetsContext = createContext<MoveTargetsSource | null>(null);

export const MoveTargetsProvider = MoveTargetsContext.Provider;

export const useMoveTargetsSource = () => useContext(MoveTargetsContext);
