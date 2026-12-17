/**
 * Motion Presets — Reusable animation configs for motion/react (v12)
 *
 * Usage:
 *   import { motion } from "motion/react";
 *   import { presets } from "@/styles/motion";
 *
 *   <motion.div {...presets.fadeIn} />
 *   <motion.div {...presets.slideUp} />
 *   <motion.button {...presets.press} />
 */

import type { MotionProps } from 'motion/react';

// ── Easing curves ──────────────────────────────────────────────────────
export const ease = {
  /** Smooth default — great for most transitions */
  smooth: [0.4, 0, 0.2, 1] as const,
  /** Quick start, gentle end — entering */
  enter: [0, 0, 0.2, 1] as const,
  /** Slow start, quick end — exiting */
  exit: [0.4, 0, 1, 1] as const,
  /** Springy bounce — playful interactions */
  bounce: [0.34, 1.56, 0.64, 1] as const,
  /** Apple-like spring */
  spring: { type: 'spring' as const, stiffness: 400, damping: 30 },
  /** Soft spring — modals, overlays */
  softSpring: { type: 'spring' as const, stiffness: 300, damping: 25 },
};

// ── Duration tokens ────────────────────────────────────────────────────
export const duration = {
  instant: 0.1,
  fast: 0.15,
  normal: 0.2,
  medium: 0.3,
  slow: 0.5,
};

// ── Presets ─────────────────────────────────────────────────────────────

/** Fade in from transparent */
export const fadeIn: MotionProps = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: duration.normal, ease: ease.smooth },
};

/** Fade in + slide up (cards, modals, popovers) */
export const slideUp: MotionProps = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 8 },
  transition: { duration: duration.medium, ease: ease.smooth },
};

/** Fade in + slide down (dropdowns, menus) */
export const slideDown: MotionProps = {
  initial: { opacity: 0, y: -8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: duration.medium, ease: ease.smooth },
};

/** Fade in + slide from left (sidebars, drawers) */
export const slideLeft: MotionProps = {
  initial: { opacity: 0, x: -16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -16 },
  transition: { duration: duration.medium, ease: ease.smooth },
};

/** Fade in + slide from right */
export const slideRight: MotionProps = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 16 },
  transition: { duration: duration.medium, ease: ease.smooth },
};

/** Scale up from center (tooltips, popovers, badges) */
export const scaleIn: MotionProps = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
  transition: { duration: duration.normal, ease: ease.smooth },
};

/** Pop in with overshoot (notifications, success states) */
export const popIn: MotionProps = {
  initial: { opacity: 0, scale: 0.8 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.8 },
  transition: { duration: duration.medium, ease: ease.bounce },
};

/** Button press — use with whileTap */
export const press: MotionProps = {
  whileTap: { scale: 0.97 },
  transition: { duration: duration.instant },
};

/** Hover lift — subtle float effect */
export const hoverLift: MotionProps = {
  whileHover: { y: -2 },
  transition: { duration: duration.fast, ease: ease.smooth },
};

/** Hover grow — subtle scale up */
export const hoverGrow: MotionProps = {
  whileHover: { scale: 1.02 },
  transition: { duration: duration.fast, ease: ease.smooth },
};

/** Pulse — attention-drawing loop */
export const pulse: MotionProps = {
  animate: { scale: [1, 1.05, 1] },
  transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' },
};

/** Shake — error/validation feedback */
export const shake: MotionProps = {
  animate: { x: [0, -4, 4, -4, 4, 0] },
  transition: { duration: 0.4, ease: 'easeInOut' },
};

/** Stagger children — for lists */
export const staggerContainer: MotionProps = {
  initial: 'hidden',
  animate: 'visible',
  transition: { staggerChildren: 0.05 },
};

export const staggerItem: MotionProps = {
  variants: {
    hidden: { opacity: 0, y: 8 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: duration.medium, ease: ease.smooth },
    },
  },
};

/** Collapse/expand — for accordions, expandable sections */
export const collapse: MotionProps = {
  initial: { height: 0, opacity: 0 },
  animate: { height: 'auto', opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: { duration: duration.medium, ease: ease.smooth },
};

// ── All presets as a single object ──────────────────────────────────────
export const presets = {
  fadeIn,
  slideUp,
  slideDown,
  slideLeft,
  slideRight,
  scaleIn,
  popIn,
  press,
  hoverLift,
  hoverGrow,
  pulse,
  shake,
  staggerContainer,
  staggerItem,
  collapse,
} as const;
