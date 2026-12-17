'use client';

import { useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { StepIllustration } from './StepIllustration';
import { FakeCursor } from './manageOrders/FakeCursor';
import { FocusRing } from './manageOrders/FocusRing';
import { RowHighlight } from './manageOrders/RowHighlight';
import { SearchTyping } from './manageOrders/SearchTyping';
import { CURSOR_PATH, SEARCH_QUERY, TYPE_SPEED_MS } from '@/constants/homeWorkflow.constant';

export function ManageOrdersIllustration() {
  const [stop, setStop] = useState(0);
  const [typed, setTyped] = useState(0);
  const prefersReducedMotion = useReducedMotion();
  const current = CURSOR_PATH[stop];
  const isTyping = current.typing === true;

  useEffect(() => {
    if (!isTyping) {
      setTyped(0);
      return;
    }
    if (typed >= SEARCH_QUERY.length) return;
    const id = setTimeout(() => setTyped(typed + 1), TYPE_SPEED_MS);
    return () => clearTimeout(id);
  }, [isTyping, typed]);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const id = setTimeout(() => setStop((stop + 1) % CURSOR_PATH.length), current.hold);
    return () => clearTimeout(id);
  }, [stop, current.hold, prefersReducedMotion]);

  if (prefersReducedMotion) return <StepIllustration step='orders' />;

  return (
    // Pinned to the light palette: every overlay below is registered against the
    // baked screenshot, which stays light whatever theme the page is in. Letting
    // the tokens follow a dark theme paints a black bar over the row and the
    // search field.
    <div data-theme='light' className='relative h-full w-full'>
      <StepIllustration step='orders' />
      <RowHighlight row={current.row} />
      {current.focus && <FocusRing rect={current.focus} />}
      {isTyping && <SearchTyping typed={typed} />}
      <FakeCursor stop={stop} at={current} />
    </div>
  );
}
