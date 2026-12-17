/**
 * withUndoRedo — Zustand middleware for session-scoped undo/redo.
 *
 * Concept (mirrors skewSessionStore pattern):
 *  - `baseline`  — the snapshot recorded when the session was started (reset).
 *                  Undo can walk back past `present` all the way to baseline.
 *  - `past`      — stack of committed snapshots older than present.
 *  - `present`   — current snapshot.
 *  - `future`    — stack of snapshots available for redo.
 *
 * ⚠️  IMPORTANT — Default equality:
 *   The default `equal` is `deepEqual` (see below), a reference-short-circuited
 *   deep compare that avoids serialising the whole snapshot on every commit.
 *   For most plain-object/array snapshots this is correct and fast. Override
 *   `equal` only when you need a different definition of equality.
 *
 * ⚠️  IMPORTANT — Memory:
 *   Without a `limit`, the `past` stack grows without bound.  Always set a
 *   reasonable `limit` (e.g. 100) when snapshots are large (e.g. serialised
 *   Konva stage JSON).
 *
 * Usage:
 *   type MySnap = { x: number };
 *
 *   const useMyStore = create<MyState>()(
 *     withUndoRedo<MySnap, MyState>({
 *       // `equal` defaults to deepEqual — no need to supply one.
 *       // Recommended — cap the past stack size.
 *       limit: 100,
 *     })((set, get, undoApi) => ({
 *       ...undoApi,   // baseline, present, past, future, canUndo, canRedo,
 *                     // reset, commit, undo, redo, clear
 *       myValue: 0,
 *       setMyValue: (v) => set({ myValue: v }),
 *     })),
 *   );
 *
 * Keys injected into the store:
 *   baseline    — Snapshot | null
 *   present     — Snapshot | null
 *   past        — Snapshot[]
 *   future      — Snapshot[]
 *   canUndo     — boolean
 *   canRedo     — boolean
 *   reset(snap) — begin a new session; sets baseline + present, clears stacks
 *   commit(snap)— push present → past, set present = snap, clear future
 *   undo()      — pop past, or revert to baseline; returns snapshot or null
 *   redo()      — pop future; returns snapshot or null
 *   clear()     — wipe everything back to initial state (does NOT set baseline)
 *   replacePresent(next) — swap `present` in place with NO history entry (see below)
 */

import type { StateCreator, StoreApi } from 'zustand';

// ─── Public types ─────────────────────────────────────────────────────────────

export interface UndoRedoSlice<Snapshot> {
  baseline: Snapshot | null;
  present: Snapshot | null;
  past: Snapshot[];
  future: Snapshot[];
  canUndo: boolean;
  canRedo: boolean;
  /** Start a new session anchored at `initial`. Must be called before commit/undo/redo. */
  reset: (initial: Snapshot) => void;
  /**
   * Push the current present to the past stack and set `next` as the new present.
   * No-op (with a dev warning) if `reset()` has not been called yet.
   * No-op if `next` is considered equal to `present` via the `equal` option.
   */
  commit: (next: Snapshot) => void;
  /**
   * Undo one step.
   * - If `past` is non-empty: pops the top entry and makes it present.
   * - If `past` is empty but present ≠ baseline: reverts to baseline.
   *   (This is the "first undo always goes back to the session start" behaviour.
   *    Document this to avoid surprising end-users.)
   * Returns the snapshot that became present, or null if nothing to undo.
   */
  undo: () => Snapshot | null;
  /** Redo one step. Returns the snapshot that became present, or null if nothing to redo. */
  redo: () => Snapshot | null;
  /** Reset all undo/redo state to null / empty without setting a new baseline. */
  clear: () => void;
  /**
   * Swaps `present` for `next` WITHOUT pushing the old present onto `past` and
   * without touching `future` — no history entry is created. If `past` is
   * empty, `baseline` is replaced too (past empty ⇒ present content == baseline
   * content, so this keeps that invariant instead of creating a false diff).
   * No-op if `present` is `null` (session not started yet).
   *
   * Use for state transitions that must not be individually undoable, e.g. a
   * page switch: the pending auto-commit timer's eventual `commit(snapFrom())`
   * call sees a snapshot equal to the now-current `present` and is skipped.
   */
  replacePresent: (next: Snapshot) => void;
  /** Returns the whole history (baseline/present/past/future) so it can be parked and restored later. */
  exportHistory: () => UndoRedoHistory<Snapshot>;
  /**
   * Replaces the whole history with `history` (e.g. one parked by
   * {@link exportHistory}) and recomputes `canUndo`/`canRedo`. Used to keep a
   * separate undo stack per document page.
   */
  importHistory: (history: UndoRedoHistory<Snapshot>) => void;
  /** Drops history entries that equal their neighbour (e.g. after a history-wide rewrite). */
  collapseHistory: (equal?: (a: Snapshot, b: Snapshot) => boolean) => void;
}

/** A complete, detachable undo/redo history. */
export interface UndoRedoHistory<Snapshot> {
  baseline: Snapshot | null;
  present: Snapshot | null;
  past: Snapshot[];
  future: Snapshot[];
}

export interface WithUndoRedoOptions<Snapshot> {
  /**
   * Return `true` when two snapshots are considered identical (commit is skipped).
   *
   * Default: `deepEqual` — a reference-short-circuited deep compare that
   * avoids serialising the whole snapshot on every commit. For plain
   * object/array snapshots this is the right default. Override only when
   * you need a different equality definition (e.g. comparing a single
   * primitive field, or handling non-JSON-safe values like `Date`/`Map`).
   */
  equal?: (a: Snapshot, b: Snapshot) => boolean;
  /**
   * Maximum number of entries kept in `past`. Oldest entries are discarded
   * first.  Default: unlimited (not recommended for large snapshots).
   */
  limit?: number;
}

type InnerCreator<Snapshot, State extends UndoRedoSlice<Snapshot>> = (
  set: StoreApi<State>['setState'],
  get: StoreApi<State>['getState'],
  undoApi: UndoRedoSlice<Snapshot>,
) => State;

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function deepEqual<T>(a: T, b: T): boolean {
  if (a === b) return true;
  if (a == null || b == null) return false;

  const aType = typeof a;
  const bType = typeof b;
  if (aType !== bType) return false;
  if (aType !== 'object') return false;

  const aArr = Array.isArray(a);
  const bArr = Array.isArray(b);
  if (aArr !== bArr) return false;

  if (aArr) {
    const aa = a as unknown as unknown[];
    const bb = b as unknown as unknown[];
    if (aa.length !== bb.length) return false;
    for (let i = 0; i < aa.length; i += 1) {
      if (!deepEqual(aa[i], bb[i])) return false;
    }
    return true;
  }

  const aObj = a as Record<string, unknown>;
  const bObj = b as Record<string, unknown>;
  const aKeys = Object.keys(aObj);
  const bKeys = Object.keys(bObj);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    if (!Object.hasOwn(bObj, key)) return false;
    if (!deepEqual(aObj[key], bObj[key])) return false;
  }
  return true;
}

const defaultEqual = deepEqual;

const isDev = typeof process !== 'undefined' && process.env?.NODE_ENV === 'development';

function computeFlags<Snap>(s: {
  baseline: Snap | null;
  present: Snap | null;
  past: Snap[];
  future: Snap[];
  equal: (a: Snap, b: Snap) => boolean;
}): { canUndo: boolean; canRedo: boolean } {
  return {
    canUndo:
      s.past.length > 0 ||
      (s.present != null && s.baseline != null && !s.equal(s.present, s.baseline)),
    canRedo: s.future.length > 0,
  };
}

/** Trim `arr` to at most `max` entries, keeping the *newest* (tail) entries. */
function trimPast<T>(arr: T[], max: number | undefined): T[] {
  if (max == null || arr.length <= max) return arr;
  return arr.slice(arr.length - max);
}

export function collapseEqualHistory<Snap>(
  history: UndoRedoHistory<Snap>,
  equal: (a: Snap, b: Snap) => boolean = defaultEqual,
): UndoRedoHistory<Snap> {
  const { present } = history;
  if (present == null) return history;
  const past: Snap[] = [];
  for (const entry of history.past) {
    const previous = past[past.length - 1];
    if (previous === undefined || !equal(previous, entry)) past.push(entry);
  }
  while (past.length > 0 && equal(past[past.length - 1], present)) past.pop();
  const future: Snap[] = [];
  for (const entry of history.future) {
    if (!equal(future[future.length - 1] ?? present, entry)) future.push(entry);
  }
  const baseline =
    past.length === 0 && history.baseline != null && equal(history.baseline, present)
      ? present
      : history.baseline;
  if (
    past.length === history.past.length &&
    future.length === history.future.length &&
    baseline === history.baseline
  ) {
    return history;
  }
  return { ...history, baseline, past, future };
}

// ─── Middleware ───────────────────────────────────────────────────────────────

/**
 * Higher-order function that returns a Zustand middleware.
 *
 * The inner `creator` receives `(set, get, undoApi)` where `undoApi` is the
 * pre-built undo/redo slice — spread it into the store initialiser to expose
 * all undo/redo actions alongside the store's own state.
 */
export function withUndoRedo<Snapshot, State extends UndoRedoSlice<Snapshot>>(
  options: WithUndoRedoOptions<Snapshot> = {},
) {
  const eq = options.equal ?? defaultEqual<Snapshot>;
  const limit = options.limit;

  return (creator: InnerCreator<Snapshot, State>): StateCreator<State> => {
    return (set, get, _api) => {
      // ── Slice ──────────────────────────────────────────────────────────────
      const undoApi: UndoRedoSlice<Snapshot> = {
        baseline: null,
        present: null,
        past: [],
        future: [],
        canUndo: false,
        canRedo: false,

        // ── reset ────────────────────────────────────────────────────────────
        reset(initial) {
          const flags = computeFlags({
            baseline: initial,
            present: initial,
            past: [],
            future: [],
            equal: eq,
          });
          set({
            baseline: initial,
            present: initial,
            past: [],
            future: [],
            ...flags,
          } as unknown as Partial<State>);
        },

        // ── commit ───────────────────────────────────────────────────────────
        commit(next) {
          const { present, past, baseline } = get();

          if (present == null) {
            if (isDev) {
              console.warn(
                '[withUndoRedo] commit() was called before reset(). ' +
                  'Call reset(initialSnapshot) first to start a session.',
              );
            }
            return;
          }

          // Skip if snapshot hasn't changed.
          if (eq(present, next)) return;

          const newPast = trimPast([...past, present], limit);

          const flags = computeFlags({
            baseline,
            present: next,
            past: newPast,
            future: [],
            equal: eq,
          });

          set({
            past: newPast,
            present: next,
            future: [],
            ...flags,
          } as unknown as Partial<State>);
        },

        // ── undo ─────────────────────────────────────────────────────────────
        undo() {
          const { past, present, future, baseline } = get();

          if (present == null || baseline == null) return null;

          // No past entries — revert to baseline if different.
          // NOTE: this means the very first undo always jumps all the way back
          // to the session-start snapshot.  This is intentional but may
          // surprise users if baseline is far from present.
          if (past.length === 0) {
            if (eq(present, baseline)) return null;
            const newFuture = [present, ...future];
            const flags = computeFlags({
              baseline,
              present: baseline,
              past: [],
              future: newFuture,
              equal: eq,
            });
            set({
              present: baseline,
              future: newFuture,
              ...flags,
            } as unknown as Partial<State>);
            return baseline;
          }

          // Normal undo: pop the top of past.
          const prev = past[past.length - 1];
          const newPast = past.slice(0, -1);
          const newFuture = [present, ...future];
          const flags = computeFlags({
            baseline,
            present: prev,
            past: newPast,
            future: newFuture,
            equal: eq,
          });
          set({
            past: newPast,
            present: prev,
            future: newFuture,
            ...flags,
          } as unknown as Partial<State>);
          return prev;
        },

        // ── redo ─────────────────────────────────────────────────────────────
        redo() {
          const { past, present, future, baseline } = get();

          if (present == null || future.length === 0) return null;

          const next = future[0];
          const newFuture = future.slice(1);
          const newPast = trimPast([...past, present], limit);
          const flags = computeFlags({
            baseline,
            present: next,
            past: newPast,
            future: newFuture,
            equal: eq,
          });
          set({
            past: newPast,
            present: next,
            future: newFuture,
            ...flags,
          } as unknown as Partial<State>);
          return next;
        },

        // ── clear ─────────────────────────────────────────────────────────────
        clear() {
          set({
            baseline: null,
            present: null,
            past: [],
            future: [],
            canUndo: false,
            canRedo: false,
          } as unknown as Partial<State>);
        },

        // ── replacePresent ───────────────────────────────────────────────────
        replacePresent(next) {
          const { present, past, baseline } = get();
          if (present == null) return;

          const nextBaseline = past.length === 0 ? next : baseline;
          const flags = computeFlags({
            baseline: nextBaseline,
            present: next,
            past,
            future: get().future,
            equal: eq,
          });
          set({
            baseline: nextBaseline,
            present: next,
            ...flags,
          } as unknown as Partial<State>);
        },

        // ── exportHistory / importHistory ────────────────────────────────────
        exportHistory() {
          const { baseline, present, past, future } = get();
          return { baseline, present, past, future };
        },

        importHistory(history) {
          const flags = computeFlags({ ...history, equal: eq });
          set({
            baseline: history.baseline,
            present: history.present,
            past: history.past,
            future: history.future,
            ...flags,
          } as unknown as Partial<State>);
        },

        collapseHistory(equal = eq) {
          const history = undoApi.exportHistory();
          const collapsed = collapseEqualHistory(history, equal);
          if (collapsed !== history) undoApi.importHistory(collapsed);
        },
      };

      return creator(set, get, undoApi);
    };
  };
}
