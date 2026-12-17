import { create } from 'zustand';
import { withUndoRedo, type UndoRedoSlice } from '@/stores/middleware/withUndoRedo';
import type { WarpSessionSnapshot } from './types';

export type WarpSnapshot = WarpSessionSnapshot;

interface WarpSessionState extends UndoRedoSlice<WarpSnapshot> {}

export const useWarpSessionStore = create<WarpSessionState>()(
  withUndoRedo<WarpSnapshot, WarpSessionState>({
    limit: 100,
  })((_set, _get, undoApi) => ({
    ...undoApi,
  })),
);
