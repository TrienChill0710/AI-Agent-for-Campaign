'use client';

import { motion, useAnimationControls, useReducedMotion } from 'motion/react';
import type { ValueTransition } from 'motion/react';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { HOME_IMAGE } from '@/constants/home.constant';
import {
  ARTWORK_CARD,
  ARTWORK_CYCLE_MS,
  ARTWORK_DIM_OPACITY,
  ARTWORK_LEAD_IN,
  ARTWORK_OBJECTS,
  ARTWORK_REVEAL_DELAY,
  ARTWORK_REVEAL_DURATION,
  ARTWORK_SPRING,
  ARTWORK_TOOLBAR,
} from '@/constants/homeWorkflow.constant';
import { layerStyle } from '@/utils/homeWorkflow.util';
import { ArtworkLayer } from './createArtwork/ArtworkLayer';

const CYCLE_S = ARTWORK_CYCLE_MS / 1000;

/**
 * Opacity beat shared by all five pieces.
 *
 * They are on screen from the start of the cycle, wait their turn scattered
 * outside the artwork, and dissolve together the moment the reveal begins — so
 * the keyframes are the same for every piece and only the travel is staggered.
 */
const PIECE_FADE_DURATION = ARTWORK_REVEAL_DELAY + ARTWORK_REVEAL_DURATION;

const PIECE_FADE = {
  duration: PIECE_FADE_DURATION,
  times: [0, 0.25 / PIECE_FADE_DURATION, ARTWORK_REVEAL_DELAY / PIECE_FADE_DURATION, 1],
  // One easing per segment. A single easing across the whole run would be
  // applied to overall progress and drag the `times` marks off their moments —
  // the pieces started dissolving while the last two were still in flight.
  ease: ['easeOut', 'linear', 'easeOut'],
} satisfies ValueTransition;

export function CreateArtworkIllustration() {
  const prefersReducedMotion = useReducedMotion();
  const [cycle, setCycle] = useState(0);
  const artwork = useAnimationControls();

  // One tick drives both halves of the loop: the objects remount on `cycle` and
  // replay their spring, the centre artwork is re-driven through the same beat
  // by controls so its <Image> never unmounts and never flashes.
  useEffect(() => {
    if (prefersReducedMotion) return;
    const id = setInterval(() => setCycle((c) => c + 1), ARTWORK_CYCLE_MS);
    return () => clearInterval(id);
  }, [prefersReducedMotion]);

  /*
   * `cycle` is the trigger rather than a value read inside: each tick replays
   * the reveal. Dropping it would run the sequence once and never again.
   */
  // biome-ignore lint/correctness/useExhaustiveDependencies: cycle re-triggers the replay
  useEffect(() => {
    if (prefersReducedMotion) return;
    let cancelled = false;

    const play = async () => {
      artwork.set({ opacity: ARTWORK_DIM_OPACITY });
      await artwork.start({
        opacity: 1,
        transition: { delay: ARTWORK_REVEAL_DELAY, duration: ARTWORK_REVEAL_DURATION },
      });
      if (cancelled) return;
      // Dim again just before the objects are swapped back to their start.
      await artwork.start({
        opacity: ARTWORK_DIM_OPACITY,
        transition: {
          delay: CYCLE_S - ARTWORK_REVEAL_DELAY - 2 * ARTWORK_REVEAL_DURATION,
          duration: ARTWORK_REVEAL_DURATION,
        },
      });
    };

    play();
    return () => {
      cancelled = true;
    };
  }, [cycle, prefersReducedMotion, artwork]);

  return (
    // Pinned to the light palette: the overlays below are registered against
    // baked screenshots, which stay light whatever theme the page is in.
    <div data-theme='light' className='relative h-full w-full'>
      <ArtworkLayer name='toolbar' alt='Artwork editor toolbar' {...ARTWORK_TOOLBAR} />

      <div
        className='absolute rounded-2xl outline outline-(--border-neutral-light-hover) -outline-offset-1'
        style={layerStyle(ARTWORK_CARD.x, ARTWORK_CARD.y, ARTWORK_CARD.w, ARTWORK_CARD.h)}
      />

      <motion.div
        className='absolute'
        style={layerStyle(519.3, 40, 358.5, 448)}
        initial={prefersReducedMotion ? false : { opacity: ARTWORK_DIM_OPACITY }}
        animate={artwork}
      >
        <Image
          src={HOME_IMAGE.artworkLayer('bg')}
          alt='Artwork "just chill"'
          width={359}
          height={448}
          className='h-full w-full'
          unoptimized
          priority
        />
      </motion.div>

      {ARTWORK_OBJECTS.map((o) => (
        <motion.div
          key={`${o.name}-${cycle}`}
          className='absolute'
          // Resting place is the slot the piece occupies inside the artwork; it
          // starts out at the scattered position and travels inwards.
          style={layerStyle(o.from.x, o.from.y, o.w, o.h)}
          initial={
            prefersReducedMotion
              ? false
              : { x: o.to.x - o.from.x, y: o.to.y - o.from.y, opacity: 0 }
          }
          animate={{ x: 0, y: 0, opacity: prefersReducedMotion ? 1 : [0, 1, 1, 0] }}
          transition={{
            ...ARTWORK_SPRING,
            delay: ARTWORK_LEAD_IN + o.delay,
            // No delay here on purpose: the piece is visible outside the artwork
            // from the top of the cycle and only its travel waits for its beat.
            // It dissolves as the artwork reaches full, so it never lingers and
            // doubles the pixels underneath it.
            opacity: PIECE_FADE,
          }}
        >
          {/* Bobs only while the piece is still waiting outside, and settles back
              on zero before it sets off. Once it is in the artwork it must be
              perfectly still, or it drifts against the pixels it landed on. */}
          <motion.div
            className='h-full w-full'
            animate={prefersReducedMotion ? undefined : { y: [0, -3, 3, 0] }}
            transition={{
              duration: Math.min(o.floatDuration, ARTWORK_LEAD_IN + o.delay),
              ease: 'easeInOut',
            }}
          >
            <Image
              src={HOME_IMAGE.artworkLayer(o.name)}
              alt={o.alt}
              width={Math.round(o.w)}
              height={Math.round(o.h)}
              className='h-full w-full'
              unoptimized
              priority
            />
          </motion.div>
        </motion.div>
      ))}
    </div>
  );
}
