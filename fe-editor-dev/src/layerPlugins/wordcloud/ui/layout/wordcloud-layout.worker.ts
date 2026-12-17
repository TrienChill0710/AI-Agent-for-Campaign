/**
 * The Word Cloud layout worker: runs the pure layout off the main thread (outlines are
 * measured on the main thread and sent in).
 */
import {
  layoutWordcloud,
  ringsLookup,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-wordcloud';
import { WcLayoutMessage } from '../wordcloud-ui.enum';
import type { WcLayoutReply, WcLayoutRequest } from './wordcloud-layout-protocol';

/** The worker global, typed here: the project's `lib` is the DOM, not `webworker`. */
const scope = self as unknown as {
  postMessage(reply: WcLayoutReply): void;
  onmessage: ((event: MessageEvent<WcLayoutRequest>) => void) | null;
};

scope.onmessage = (event) => {
  const { id, input, inputsHash, outlines } = event.data;
  let reply: WcLayoutReply;
  try {
    const result = layoutWordcloud(input, ringsLookup(outlines), inputsHash);
    reply = { type: WcLayoutMessage.RESULT, id, result };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    reply = { type: WcLayoutMessage.ERROR, id, message };
  }
  scope.postMessage(reply);
};
