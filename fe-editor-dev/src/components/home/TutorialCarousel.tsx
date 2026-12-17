'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Children, type ReactNode } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import { TUTORIAL_CARD } from '@/constants/home.constant';
import { useSwiperNavigation } from '@/hooks/useSwiperNavigation';

const ARROW =
  'absolute top-1/2 z-10 flex size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl bg-(--background-neutral-light) text-(--content-neutral-medium) opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100';

function EdgeFade({ side }: { side: 'left' | 'right' }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-y-0 z-10 w-10 ${
        side === 'left' ? 'left-0' : 'right-0'
      }`}
      style={{
        background: `linear-gradient(to ${side === 'left' ? 'right' : 'left'}, var(--background-common-surface) 15%, transparent 100%)`,
      }}
    />
  );
}

export default function TutorialCarousel({ children }: { children: ReactNode }) {
  const slides = Children.toArray(children);
  const { swiperInstance, isBeginning, isEnd, handleSwiper, handleSlideChange } =
    useSwiperNavigation(slides.length);

  return (
    <div className='group relative'>
      <Swiper
        slidesPerView='auto'
        slidesPerGroupAuto
        spaceBetween={TUTORIAL_CARD.gap}
        grabCursor
        onSwiper={handleSwiper}
        onSlideChange={handleSlideChange}
        onReachBeginning={handleSlideChange}
        onReachEnd={handleSlideChange}
        onFromEdge={handleSlideChange}
        className='cursor-grab active:cursor-grabbing'
      >
        {slides.map((slide, index) => (
          <SwiperSlide key={index} style={{ width: TUTORIAL_CARD.width }}>
            {slide}
          </SwiperSlide>
        ))}
      </Swiper>

      {!isBeginning && (
        <>
          <EdgeFade side='left' />
          <button
            type='button'
            onClick={() => swiperInstance?.slidePrev()}
            aria-label='Xem video trước đó'
            className={`${ARROW} left-4`}
          >
            <ChevronLeft size={24} />
          </button>
        </>
      )}

      {!isEnd && (
        <>
          <EdgeFade side='right' />
          <button
            type='button'
            onClick={() => swiperInstance?.slideNext()}
            aria-label='Xem thêm video'
            className={`${ARROW} right-4`}
          >
            <ChevronRight size={24} />
          </button>
        </>
      )}
    </div>
  );
}
