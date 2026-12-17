import type { TemporalState } from 'zundo';
import { useStoreWithEqualityFn } from 'zustand/traditional';
import { useAppStore, type AppZustandState } from './appStore';

const identity = <S>(s: S) => s;

export function useTemporalAppStore(): TemporalState<AppZustandState>;
export function useTemporalAppStore<T>(
  selector: (state: TemporalState<AppZustandState>) => T,
  equality?: (a: T, b: T) => boolean,
): T;
export function useTemporalAppStore<T>(
  selector?: (state: TemporalState<AppZustandState>) => T,
  equality?: (a: T, b: T) => boolean,
): TemporalState<AppZustandState> | T {
  const api = useAppStore.temporal;
  return useStoreWithEqualityFn(
    api,
    (selector ?? identity) as (state: TemporalState<AppZustandState>) => T,
    equality,
  );
}
