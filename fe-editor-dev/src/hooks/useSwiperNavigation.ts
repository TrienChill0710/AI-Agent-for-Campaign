'use client';

import { useEffect, useState } from 'react';
import type { Swiper as SwiperType } from 'swiper';

export function useSwiperNavigation(slideCount: number) {
  const [swiperInstance, setSwiperInstance] = useState<SwiperType | null>(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(true);

  const handleSlideChange = (swiper: SwiperType) => {
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  };

  const handleSwiper = (swiper: SwiperType) => {
    setSwiperInstance(swiper);
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: slideCount triggers swiper.update() when slides are added/removed
  useEffect(() => {
    if (!swiperInstance || (swiperInstance as any).destroyed) return;

    const raf = window.requestAnimationFrame(() => {
      if ((swiperInstance as any).destroyed) return;
      swiperInstance.update();
      setIsBeginning(swiperInstance.isBeginning);
      setIsEnd(swiperInstance.isEnd);
    });

    return () => window.cancelAnimationFrame(raf);
  }, [swiperInstance, slideCount]);

  return {
    swiperInstance,
    isBeginning,
    isEnd,
    handleSwiper,
    handleSlideChange,
  };
}
