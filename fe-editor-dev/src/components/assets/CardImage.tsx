'use client';

import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';

export default function CardImage({ onLoad, onError, className = '', ...props }: ImageProps) {
  const [isSettled, setIsSettled] = useState(false);

  return (
    <>
      {!isSettled && (
        <span aria-hidden='true' className='absolute inset-0 bg-(--background-neutral-light)' />
      )}
      <Image
        {...props}
        className={`${className} transition-opacity duration-200 ${
          isSettled ? 'opacity-100' : 'opacity-0'
        }`}
        onLoad={(event) => {
          setIsSettled(true);
          onLoad?.(event);
        }}
        onError={(event) => {
          setIsSettled(true);
          onError?.(event);
        }}
      />
    </>
  );
}
