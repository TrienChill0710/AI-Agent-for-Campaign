import type React from 'react';

export default function SkeletonBlock({
  className,
  style,
}: {
  className: string;
  style?: React.CSSProperties;
}): React.ReactElement {
  return (
    <div
      aria-hidden='true'
      className={`animate-pulse rounded-lg bg-(--background-neutral-light) ${className}`}
      style={style}
    />
  );
}
