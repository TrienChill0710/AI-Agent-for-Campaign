import { afterEach, describe, expect, it, vi } from 'vitest';

type ChannelModule = typeof import('@/utils/fiora-link-channel.util');

/** Every fresh import is another "tab" (its own TAB_ID). */
async function openTab(): Promise<ChannelModule> {
  vi.resetModules();
  return import('@/utils/fiora-link-channel.util');
}

const cleanups: Array<() => void> = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

describe('fiora link channel — keeps MakeIt tabs in sync (P05 UC01 step 5, IN-04)', () => {
  it('another MakeIt tab is open: it gets the change and acks → publish resolves true', async () => {
    const settingsTab = await openTab();
    const onChange = vi.fn();
    cleanups.push(settingsTab.subscribeFioraLinkChanges(onChange));

    const connectTab = await openTab();
    await expect(connectTab.publishFioraLinkChange(1000)).resolves.toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('no MakeIt tab is open → times out and resolves false', async () => {
    const connectTab = await openTab();
    await expect(connectTab.publishFioraLinkChange(50)).resolves.toBe(false);
  });

  it("ignores the tab's own message (no self-ack, no second reload)", async () => {
    const tab = await openTab();
    const onChange = vi.fn();
    cleanups.push(tab.subscribeFioraLinkChanges(onChange));
    await expect(tab.publishFioraLinkChange(50)).resolves.toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('no BroadcastChannel in the browser → no error, publish resolves false', async () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    try {
      const tab = await openTab();
      const unsubscribe = tab.subscribeFioraLinkChanges(vi.fn());
      expect(() => unsubscribe()).not.toThrow();
      await expect(tab.publishFioraLinkChange(50)).resolves.toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
