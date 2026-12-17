import { WORKFLOW_FRAME } from '@/constants/homeWorkflow.constant';
import type { WorkflowRect } from '@/interfaces/home.interface';

/** Turn a point in the workflow frame into absolute percentage styles. */
export const at = (x: number, y: number) => ({
  left: `${(x / WORKFLOW_FRAME.w) * 100}%`,
  top: `${(y / WORKFLOW_FRAME.h) * 100}%`,
});

/** Same for a full rectangle. */
export const rectStyle = (r: WorkflowRect) => ({
  ...at(r.x, r.y),
  width: `${(r.w / WORKFLOW_FRAME.w) * 100}%`,
  height: `${(r.h / WORKFLOW_FRAME.h) * 100}%`,
});

/** Position and size an artwork layer. */
export const layerStyle = (x: number, y: number, w: number, h: number) => ({
  ...at(x, y),
  width: `${(w / WORKFLOW_FRAME.w) * 100}%`,
  height: `${(h / WORKFLOW_FRAME.h) * 100}%`,
});

/** Shared entrance for every node in the workflow diagram. */
export const nodeMotion = (delay: number) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const, delay },
});
