import { createLatestTokens, type LatestTicket } from '@/lib/artwork/latestTokens';

const claimLatestUpload = createLatestTokens();
const applyQueues = new Map<string, Promise<void>>();

export type LayerUploadTicket = LatestTicket & {
  apply: (task: () => Promise<void>) => Promise<void>;
};

export function beginLayerUpload(layerId: string): LayerUploadTicket {
  return {
    ...claimLatestUpload(layerId),
    apply: (task) => {
      const run = (applyQueues.get(layerId) ?? Promise.resolve()).then(task);
      const settled: Promise<void> = run
        .catch(() => undefined)
        .then(() => {
          if (applyQueues.get(layerId) === settled) applyQueues.delete(layerId);
        });
      applyQueues.set(layerId, settled);
      return run;
    },
  };
}
