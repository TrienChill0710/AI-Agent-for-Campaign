export interface DraftRecord<TSnapshot> {
  id: string;
  name: string;
  snapshot: TSnapshot;
  contentKey: string;
  savedAt: number;
}

const dbPromises = new Map<string, Promise<IDBDatabase>>();

function isBrowser(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDb(dbName: string, version: number): Promise<IDBDatabase> {
  const existing = dbPromises.get(dbName);
  if (existing) return existing;
  const promise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(dbName, version);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('drafts')) {
        request.result.createObjectStore('drafts', { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  dbPromises.set(dbName, promise);
  return promise;
}

export function createDraftStorage<TSnapshot, TExtra extends object = object>(
  dbName: string,
  version = 1,
) {
  const NEW_DRAFT_KEY = '__new__';

  function resolveDraftKey(id: string | number | null): string {
    if (id === null || id === undefined) return NEW_DRAFT_KEY;
    return String(id);
  }

  async function saveDraft(
    id: string,
    name: string,
    snapshot: TSnapshot,
    contentKey: string,
    extra?: TExtra,
  ): Promise<void> {
    if (!isBrowser()) return;
    const db = await openDb(dbName, version);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('drafts', 'readwrite');
      const record = {
        ...extra,
        id,
        name,
        snapshot,
        contentKey,
        savedAt: Date.now(),
      } satisfies DraftRecord<TSnapshot>;
      tx.objectStore('drafts').put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getDraft(id: string): Promise<(DraftRecord<TSnapshot> & Partial<TExtra>) | null> {
    if (!isBrowser()) return null;
    const db = await openDb(dbName, version);
    return new Promise<(DraftRecord<TSnapshot> & Partial<TExtra>) | null>((resolve, reject) => {
      const tx = db.transaction('drafts', 'readonly');
      const request = tx.objectStore('drafts').get(id);
      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => reject(request.error);
    });
  }

  async function clearDraft(id: string): Promise<void> {
    if (!isBrowser()) return;
    const db = await openDb(dbName, version);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('drafts', 'readwrite');
      tx.objectStore('drafts').delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  return { resolveDraftKey, saveDraft, getDraft, clearDraft };
}
