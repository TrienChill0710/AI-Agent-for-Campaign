/**
 * The runtime plugin bake worker: runs plugins' `bake` calls off the main thread, so a slow
 * plugin (QuickJS has no JIT) never freezes the editor. Logic in `bakeWorkerHost.ts`.
 */
import {
  type BakeWorkerReply,
  type BakeWorkerRequest,
  createBakeWorkerHost,
} from './bakeWorkerHost';

/** The worker global, typed here: the project's `lib` is the DOM, not `webworker`. */
const scope = self as unknown as {
  postMessage(reply: BakeWorkerReply): void;
  onmessage: ((event: MessageEvent<BakeWorkerRequest>) => void) | null;
};
const host = createBakeWorkerHost((reply) => scope.postMessage(reply));

scope.onmessage = (event) => {
  void host.handle(event.data);
};
