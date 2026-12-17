// Channel between MakeIt tabs (same origin) for the Fiora link state:
//   - The connect tab approves → `changed` → an open Settings tab switches to Connected
//     without a reload (UC01 step 5) and answers `ack`.
//   - Nobody answers (the MakeIt tab was closed) → the connect tab goes to Settings itself.
//   - Disconnect in one tab → the other tabs go back to Not connected too (IN-04).

const CHANNEL_NAME = 'makeit.integrations.fiora';
/** How long to wait for an open MakeIt tab to answer before treating it as closed. */
export const FIORA_LINK_ACK_TIMEOUT_MS = 500;

type LinkMessage = { type: 'changed'; id: string; sender: string } | { type: 'ack'; id: string };

/** This tab — messages sent by itself are ignored (it already updated). */
const TAB_ID = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

const openChannel = (): BroadcastChannel | null =>
  typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL_NAME);

/**
 * Listens for link changes made in another tab and answers `ack`, so the sender knows a
 * MakeIt tab is still open. Returns the unsubscribe function.
 */
export function subscribeFioraLinkChanges(onChange: () => void): () => void {
  const channel = openChannel();
  if (!channel) return () => {};
  channel.onmessage = (event: MessageEvent<LinkMessage>) => {
    if (event.data?.type !== 'changed' || event.data.sender === TAB_ID) return;
    channel.postMessage({ type: 'ack', id: event.data.id } satisfies LinkMessage);
    onChange();
  };
  return () => channel.close();
}

/** Announces a link change. Resolves `true` when another MakeIt tab answers within `timeoutMs`. */
export function publishFioraLinkChange(timeoutMs = FIORA_LINK_ACK_TIMEOUT_MS): Promise<boolean> {
  const channel = openChannel();
  if (!channel) return Promise.resolve(false);
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return new Promise((resolve) => {
    const finish = (acked: boolean) => {
      clearTimeout(timer);
      channel.close();
      resolve(acked);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    channel.onmessage = (event: MessageEvent<LinkMessage>) => {
      if (event.data?.type === 'ack' && event.data.id === id) finish(true);
    };
    channel.postMessage({ type: 'changed', id, sender: TAB_ID } satisfies LinkMessage);
  });
}
