'use client';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

interface CustomScrollbarProps {
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  className?: string;
  trackClassName?: string;
  thumbClassName?: string;
}

export default function CustomScrollbar({
  scrollContainerRef,
  className = '',
  trackClassName = '',
  thumbClassName = '',
}: CustomScrollbarProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [thumbWidth, setThumbWidth] = useState(50);
  const [showScrollbar, setShowScrollbar] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const updateScrollInfo = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const { scrollLeft, scrollWidth, clientWidth } = el;
    const maxScroll = scrollWidth - clientWidth;

    setShowScrollbar(maxScroll > 0);

    if (maxScroll > 0) {
      const progress = scrollLeft / maxScroll;
      setScrollProgress(progress);
      const ratio = clientWidth / scrollWidth;
      setThumbWidth(Math.max(ratio * 100, 20));
    }
  }, [scrollContainerRef]);

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!trackRef.current || !scrollContainerRef.current) return;

    const track = trackRef.current;
    const rect = track.getBoundingClientRect();
    const clickPosition = (e.clientX - rect.left) / rect.width;

    const container = scrollContainerRef.current;
    const maxScroll = container.scrollWidth - container.clientWidth;
    container.scrollLeft = clickPosition * maxScroll;
  };

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const handleScroll = () => updateScrollInfo();
    el.addEventListener('scroll', handleScroll);

    return () => {
      el.removeEventListener('scroll', handleScroll);
    };
  }, [scrollContainerRef, updateScrollInfo]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    updateScrollInfo();

    const resizeObserver = new ResizeObserver(() => {
      updateScrollInfo();
    });

    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
    };
  }, [scrollContainerRef, updateScrollInfo]);

  if (!showScrollbar) return null;

  return (
    <div
      ref={trackRef}
      onClick={handleTrackClick}
      className={`w-14 h-2 bg-(--background-neutral-medium) rounded-full cursor-pointer relative ${className} ${trackClassName}`}
    >
      <div
        className={`absolute top-0 h-full bg-(--content-neutral-strong) rounded-full transition-[left] duration-100 ${thumbClassName}`}
        style={{
          width: `${thumbWidth}%`,
          left: `${scrollProgress * (100 - thumbWidth)}%`,
        }}
      />
    </div>
  );
}
