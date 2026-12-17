import { afterEach, describe, expect, it } from 'vitest';
import { createBakeWorkerHost, type BakeWorkerReply } from '../bakeWorkerHost';
import { badgeFiles } from './samplePlugins';

const props = { label: 'Hi', color: '#112233', fontFamily: 'Inter', rings: 2 };
const frame = { width: 100, height: 100 };
const resolved = { texts: [null], images: {} };

describe('bake worker host', () => {
  const hosts: ReturnType<typeof createBakeWorkerHost>[] = [];
  afterEach(() => {
    for (const host of hosts) host.dispose();
    hosts.length = 0;
  });

  function host() {
    const replies: BakeWorkerReply[] = [];
    const created = createBakeWorkerHost((reply) => replies.push(reply));
    hosts.push(created);
    return { host: created, replies };
  }

  it("runs the plugin's bake in its own sandbox and replies with the node", async () => {
    const { host: worker, replies } = host();
    const { manifest, code } = badgeFiles('1.1.0');
    await worker.handle({ type: 'load', key: 'k', manifest, code });
    await worker.handle({
      type: 'bake',
      id: 1,
      key: 'k',
      args: [props, frame, resolved],
      timeMs: 3000,
    });

    const reply = replies.find((r) => r.type === 'baked');
    expect(reply).toMatchObject({ type: 'baked', id: 1 });
    const node = (reply as unknown as { result: { kind: string; children: unknown[] } }).result;
    expect(node.kind).toBe('group');
    expect(node.children).toHaveLength(2); // two rings, no text laid out
  });

  it('replies with the failure of a call that throws', async () => {
    const { host: worker, replies } = host();
    const { manifest, code } = badgeFiles('1.1.0');
    await worker.handle({ type: 'load', key: 'k', manifest, code });
    // `resolved` without `images`: the plugin reads `resolved.images.bg` and throws.
    await worker.handle({ type: 'bake', id: 2, key: 'k', args: [props, frame, {}], timeMs: 3000 });

    expect(replies).toContainEqual(
      expect.objectContaining({ type: 'failed', id: 2, failure: 'threw' }),
    );
  });

  it('fails a bake for a bundle it was never given', async () => {
    const { host: worker, replies } = host();
    await worker.handle({ type: 'bake', id: 3, key: 'nope', args: [], timeMs: 100 });
    expect(replies).toContainEqual(
      expect.objectContaining({ type: 'failed', id: 3, failure: 'missing' }),
    );
  });

  it('fails a bake whose bundle does not match its manifest', async () => {
    const { host: worker, replies } = host();
    const { manifest } = badgeFiles('1.1.0');
    await worker.handle({ type: 'load', key: 'k', manifest, code: 'var plugin = {};' });
    await worker.handle({ type: 'bake', id: 4, key: 'k', args: [], timeMs: 100 });
    expect(replies).toContainEqual(
      expect.objectContaining({ type: 'failed', id: 4, failure: 'crashed' }),
    );
  });
});
