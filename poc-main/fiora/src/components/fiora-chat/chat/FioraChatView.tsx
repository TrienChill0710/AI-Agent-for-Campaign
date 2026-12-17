'use client';

import { motion } from 'motion/react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CanvasLayer } from '../engine/attachments';
import { useFioraChat } from '../engine/useFioraChat';
import { fioraTween, useFioraMotion } from '../motion';
import { Composer } from '../parts/Composer';
import { UserMessage } from '../parts/UserMessage';
import { AssistantMessage } from './AssistantMessage';
import { FAKE_LAYERS, FakeCanvas } from './FakeCanvas';
import styles from './FioraChatView.module.css';
import { easeOutCubic, SEND_SCROLL_MS, sendScrollTarget } from './sendScroll';

/** /fiora-chat — mock canvas on the left, Fiora chat on the right. Type /test. */
export function FioraChatView() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selectedRef = useRef(selectedIds);
  selectedRef.current = selectedIds;
  // The mock canvas only changes through the selection, so that is its snapshot.
  const chat = useFioraChat({
    canvas: () => ({
      key: [...selectedRef.current].sort().join(','),
      selection: FAKE_LAYERS.filter((layer) => selectedRef.current.includes(layer.id)).map(
        (layer) => layer.name,
      ),
    }),
  });
  const { d, shift, reduce } = useFioraMotion();
  const [picking, setPicking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const glideRef = useRef<number | null>(null);

  const selectedLayers = useMemo(
    () => FAKE_LAYERS.filter((layer) => selectedIds.includes(layer.id)),
    [selectedIds],
  );

  const lastUserId = useMemo(
    () => [...chat.turns].reverse().find((turn) => turn.role === 'user')?.id,
    [chat.turns],
  );

  const findTurn = useCallback(
    (id: string | undefined) =>
      id ? scrollRef.current?.querySelector<HTMLElement>(`[data-turn-id="${id}"]`) : null,
    [],
  );

  const stopGlide = useCallback(() => {
    if (glideRef.current !== null) cancelAnimationFrame(glideRef.current);
    glideRef.current = null;
    delete scrollRef.current?.dataset.gliding;
  }, []);

  // On send: stay put while there is room for the reply under the new message;
  // only when it lands too low, glide it to ~42% of the viewport (ease-out,
  // 450ms). Any manual scroll cancels the glide.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per new user message
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    const content = contentRef.current;
    const anchor = findTurn(lastUserId);
    if (!scroller || !content || !anchor) return;
    const target = sendScrollTarget({
      anchorTop: anchor.offsetTop,
      anchorHeight: anchor.offsetHeight,
      scrollTop: scroller.scrollTop,
      viewportHeight: scroller.clientHeight,
    });
    // The content never gets shorter than the bottom of the view we settle on.
    // That makes the glide target reachable, and a reply that folds (Thinking
    // → answer) can't shrink the page under the view, which would make the
    // browser snap the scroll position.
    content.style.minHeight = `${(target ?? scroller.scrollTop) + scroller.clientHeight}px`;
    if (target === null) return;
    stopGlide();
    const from = scroller.scrollTop;
    const duration = reduce ? 80 : SEND_SCROLL_MS;
    const start = performance.now();
    // Content sliding under a resting pointer must not light up hover states
    // (copy buttons, option rows) as it passes.
    scroller.dataset.gliding = 'true';
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      scroller.scrollTop = from + (target - from) * easeOutCubic(t);
      if (t < 1) {
        glideRef.current = requestAnimationFrame(step);
      } else {
        glideRef.current = null;
        delete scroller.dataset.gliding;
      }
    };
    glideRef.current = requestAnimationFrame(step);
  }, [lastUserId]);

  useEffect(() => stopGlide, [stopGlide]);

  // A drop that misses the composer must not open the file in the tab.
  useEffect(() => {
    const block = (event: DragEvent) => event.preventDefault();
    window.addEventListener('dragover', block);
    window.addEventListener('drop', block);
    return () => {
      window.removeEventListener('dragover', block);
      window.removeEventListener('drop', block);
    };
  }, []);

  const send = (text: string, attachments: Parameters<typeof chat.send>[1]) => {
    chat.send(text, attachments);
  };

  const selectLayers = (ids: string[]) => {
    setSelectedIds(ids);
    if (ids.length > 0) setPicking(false);
  };

  const mention = (layer: CanvasLayer) =>
    setSelectedIds((prev) => (prev.includes(layer.id) ? prev : [...prev, layer.id]));

  return (
    <div className={styles.page}>
      <main className={styles.canvas}>
        <FakeCanvas selectedIds={selectedIds} onSelect={selectLayers} picking={picking} />
      </main>
      <aside className={styles.panel} aria-label='Fiora chat' data-no-scroll-thumb>
        <header className={styles.header}>
          <span className={styles.title}>Fiora</span>
          <span className={styles.subtitle}>Test mode · type /test</span>
        </header>
        <div
          ref={scrollRef}
          className={styles.scroller}
          // The user's own scrolling always wins over the send glide.
          onWheel={stopGlide}
          onTouchStart={stopGlide}
          onPointerDown={stopGlide}
          onKeyDown={stopGlide}
        >
          <div ref={contentRef} className={styles.messages}>
            {chat.turns.length === 0 && (
              <p className={styles.empty}>
                Type <code>/test</code> to see every way Fiora can answer.
              </p>
            )}
            {chat.turns.map((turn) => (
              <motion.div
                key={turn.id}
                data-turn-id={turn.id}
                className={styles.turn}
                initial={{ opacity: 0, y: shift }}
                animate={{ opacity: 1, y: 0 }}
                transition={fioraTween(d('base'))}
              >
                {turn.role === 'user' ? (
                  <UserMessage text={turn.text} attachments={turn.attachments} />
                ) : (
                  <AssistantMessage
                    turn={turn}
                    busy={chat.isRunning}
                    onAction={(actionId) => chat.runAction(turn.id, actionId)}
                    onAnswer={(answers) => chat.answerQuestion(turn.id, answers)}
                    onFeedback={(feedback) => chat.setFeedback(turn.id, feedback)}
                    onRunCommand={(command) => send(command, [])}
                  />
                )}
              </motion.div>
            ))}
          </div>
        </div>
        <div className={styles.composer}>
          <Composer
            running={chat.isRunning}
            onSend={send}
            onStop={chat.stop}
            selectedLayers={selectedLayers}
            onClearLayers={() => setSelectedIds([])}
            layers={FAKE_LAYERS}
            onMentionLayer={mention}
            onSelectFromCanvas={() => setPicking(true)}
          />
        </div>
      </aside>
    </div>
  );
}
