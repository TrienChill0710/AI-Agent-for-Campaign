'use client';

import { createWordcloudLayerFromTemplate } from '@makeit-pod/core/artwork/layers/wordcloud/create-wordcloud-layer-from-template';
import { loadWordcloudContent } from './bakeWordcloudContent';

/** Any square box: the baked content (and its cache key) does not depend on where the layer sits. */
const PREBAKE_BOX = { x: 0, y: 0, width: 400, height: 400 };

const ignore = () => {};

let prebaking = false;
let queuedPrebake: string | null = null;

/**
 * Bakes a template into the shared content cache before it is inserted (hover / focus / press),
 * so the new canvas item finds it cached, or joins the bake already in flight. One at a time:
 * sweeping the pointer over the grid only keeps the last tile waiting, so the layout worker's
 * queue never fills with tiles nobody clicks.
 */
export function prebakeWordcloudTemplate(templateId: string): void {
  if (prebaking) {
    queuedPrebake = templateId;
    return;
  }
  prebaking = true;
  let baking: Promise<unknown>;
  try {
    baking = loadWordcloudContent(createWordcloudLayerFromTemplate(PREBAKE_BOX, templateId));
  } catch (error) {
    // A synchronous throw must free the latch too.
    baking = Promise.reject(error);
  }
  baking.catch(ignore).finally(() => {
    prebaking = false;
    const next = queuedPrebake;
    queuedPrebake = null;
    if (next) prebakeWordcloudTemplate(next);
  });
}
