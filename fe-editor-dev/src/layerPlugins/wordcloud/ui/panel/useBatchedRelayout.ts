'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { WordcloudLayoutPatch } from '@makeit-pod/core/artwork/layers/wordcloud/commands';
import { WcRelayoutOutcome } from '../wordcloud-ui.enum';

const BATCH_MS = 120;

/**
 * Layout edits of ONE layer (the caller keys its owner by layer id) through one relayout at a
 * time:
 * - `schedule` (steppers, toggles, pickers): edits within `BATCH_MS` merge into one request, so
 *   five stepper clicks lay out once.
 * - `now` (Generate): lays out at once.
 * `pending` = every edit asked but not on the layer yet (waiting or computing). The panel shows
 * it, so each click steps from the last one, and every request sends all of it: a newer request
 * supersedes one still computing without losing its edits. `failed` = the last layout failed
 * (its edits are dropped, the control shows the layer again). A batch still waiting when the
 * owner unmounts (tab switch, another layer selected) is sent, not lost.
 */
export function useBatchedRelayout(
  relayout: (patch: WordcloudLayoutPatch) => Promise<WcRelayoutOutcome>,
) {
  const relayoutRef = useRef(relayout);
  // Latest `relayout` for sends, kept out of render (React Compiler).
  useLayoutEffect(() => {
    relayoutRef.current = relayout;
  }, [relayout]);
  const [pending, setPendingState] = useState<WordcloudLayoutPatch>({});
  const [failed, setFailed] = useState(false);
  const pendingRef = useRef<WordcloudLayoutPatch>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Bumped per edit: only the newest request may settle `pending` when it lands. */
  const generation = useRef(0);

  const setPending = useCallback((next: WordcloudLayoutPatch) => {
    pendingRef.current = next;
    setPendingState(next);
  }, []);

  /** Sends everything pending; the newest request clears it (or reports failure). */
  const send = useCallback(async (): Promise<WcRelayoutOutcome> => {
    const mine = generation.current;
    const outcome = await relayoutRef.current(pendingRef.current);
    if (generation.current === mine && outcome !== WcRelayoutOutcome.DROPPED) {
      setPending({});
      setFailed(outcome === WcRelayoutOutcome.FAILED);
    }
    return outcome;
  }, [setPending]);

  useEffect(
    () => () => {
      if (!timer.current) return;
      clearTimeout(timer.current);
      timer.current = null;
      void relayoutRef.current(pendingRef.current);
    },
    [],
  );

  const add = useCallback(
    (patch: WordcloudLayoutPatch) => {
      generation.current++;
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      setFailed(false);
      setPending({ ...pendingRef.current, ...patch });
    },
    [setPending],
  );

  const schedule = useCallback(
    (patch: WordcloudLayoutPatch) => {
      add(patch);
      timer.current = setTimeout(() => {
        timer.current = null;
        void send();
      }, BATCH_MS);
    },
    [add, send],
  );

  const now = useCallback(
    (patch: WordcloudLayoutPatch): Promise<WcRelayoutOutcome> => {
      add(patch);
      return send();
    },
    [add, send],
  );

  return { schedule, now, pending, failed };
}
