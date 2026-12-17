import type { EditorSnapshot } from '@/stores/mockup/mockupEditorStore';
import { createDraftStorage, type DraftRecord } from '@/lib/draftStorage';

export type MockupDraftRecord = DraftRecord<EditorSnapshot>;

export function mockupContentKey(snapshot: EditorSnapshot): string {
  return JSON.stringify(snapshot);
}

const storage = createDraftStorage<EditorSnapshot>('makeit-mockup');

export const resolveDraftKey = storage.resolveDraftKey;
export const saveDraft = storage.saveDraft;
export const getDraft = storage.getDraft;
export const clearDraft = storage.clearDraft;
