export interface Tutorial {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  /** Shown top-left on the card, e.g. "2 mins". */
  duration: string;
  videoUrl?: string;
}

/** Stepper rows in the workflow diagram, matching the Figma screens. */
export type WorkflowStepId = 'build' | 'setup' | 'artwork' | 'mockup' | 'campaign' | 'orders';

export interface Step {
  id: WorkflowStepId;
  label: string;
  child?: boolean;
  href?: string;
}

export interface ArtworkObject {
  name: string;
  alt: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  w: number;
  h: number;
  delay: number;
  floatDuration: number;
}

/** One stop on the demo cursor's route. */
export interface CursorStop {
  x: number;
  y: number;
  hold: number;
  row?: number;
  click?: boolean;
  focus?: { x: number; y: number; w: number; h: number };
  typing?: boolean;
}

/** A rectangle inside the workflow frame. */
export interface WorkflowRect {
  x: number;
  y: number;
  w: number;
  h: number;
}
