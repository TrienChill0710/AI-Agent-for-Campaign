import { useCallback, useEffect, useRef, useState } from 'react';
import { useMockupEditorStore } from '@/stores/mockup';
import { REVEAL_ANIMATION_DURATION_MS } from '@/constants/editor.constants';

/**
 * Drives the "reveal" wipe animation when a mockup image is replaced.
 * Returns `animationProgress` (0–100) used to control clipPath.
 */
export function useMockupRevealAnimation() {
  const [animationProgress, setAnimationProgress] = useState(0);
  const animationRef = useRef<number | null>(null);

  const revealAnimation = useMockupEditorStore((s) => s.revealAnimation);
  const setReplacedMockupImage = useCallback(
    (v: string | null) => useMockupEditorStore.setState({ replacedMockupImage: v }),
    [],
  );
  const setRevealAnimation = useCallback(
    (v: typeof revealAnimation) => useMockupEditorStore.setState({ revealAnimation: v }),
    [],
  );

  useEffect(() => {
    if (!revealAnimation.isAnimating || !revealAnimation.newImageUrl) return;

    setAnimationProgress(0);
    const startTime = performance.now();

    const tick = (now: number) => {
      const raw = Math.min((now - startTime) / REVEAL_ANIMATION_DURATION_MS, 1);
      const eased = raw < 0.5 ? 4 * raw ** 3 : 1 - (-2 * raw + 2) ** 3 / 2;
      setAnimationProgress(eased * 100);

      if (raw < 1) {
        animationRef.current = requestAnimationFrame(tick);
      } else {
        setReplacedMockupImage(revealAnimation.newImageUrl);
        setRevealAnimation({ isAnimating: false, previousImageUrl: null, newImageUrl: null });
        setAnimationProgress(0);
      }
    };

    animationRef.current = requestAnimationFrame(tick);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [revealAnimation, setReplacedMockupImage, setRevealAnimation]);

  return { animationProgress, revealAnimation };
}
