import { create } from 'zustand';
import { temporal } from 'zundo';

export interface AppZustandState {
  ready: boolean;
}

const defaultTemporalOptions = {
  limit: 100,
} as const;

export const useAppStore = create<AppZustandState>()(
  temporal(
    (): AppZustandState => ({
      ready: true,
    }),
    defaultTemporalOptions,
  ),
);
