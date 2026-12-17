import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CollectionFolder from '@/components/assets/CollectionFolder';

vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const ITEMS = ['one.png', 'two.png', 'three.png', 'four.png'];

const renderFolder = (props: Partial<Parameters<typeof CollectionFolder>[0]> = {}) => {
  const { container } = render(<CollectionFolder images={ITEMS} {...props} />);
  const srcs = (selector: string) =>
    [...container.querySelectorAll<HTMLImageElement>(selector)].map((img) =>
      img.getAttribute('src'),
    );
  return {
    behind: srcs('[class*="translate"] img'),
    thumbnail: srcs('.group\\/thumb img'),
  };
};

describe('collection folder', () => {
  it('puts the second and third items behind a first-item thumbnail', () => {
    expect(renderFolder({ thumbnail: 'one.png' })).toEqual({
      behind: ['two.png', 'three.png'],
      thumbnail: ['one.png'],
    });
  });

  it('skips whichever item is the thumbnail, keeping the rest in order', () => {
    expect(renderFolder({ thumbnail: 'two.png', thumbnailIndex: 1 }).behind).toEqual([
      'one.png',
      'three.png',
    ]);
  });

  it('still shows the only item in the folder when it is also the thumbnail', () => {
    expect(renderFolder({ images: ['one.png'], thumbnail: 'one.png' }).behind).toEqual(['one.png']);
  });
});
