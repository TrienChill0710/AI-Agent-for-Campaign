import { create } from 'zustand';
import type { Session } from '@/interfaces/global.interface';

export interface SessionStoreState {
  session: Session | null;
  setSession: (session: Session | null) => void;
}

export const useSessionStore = create<SessionStoreState>((set) => ({
  session: null,
  setSession: (session) => set({ session }),
}));
