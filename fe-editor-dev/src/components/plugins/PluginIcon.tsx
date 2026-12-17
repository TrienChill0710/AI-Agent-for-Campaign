import { Puzzle } from 'lucide-react';

interface PluginIconProps {
  url: string | null;
}

/** A plugin's toolbar icon on a neutral tile; a puzzle piece when it has none. */
export default function PluginIcon({ url }: PluginIconProps) {
  return (
    <span className='flex size-12 shrink-0 items-center justify-center rounded-(--radius-12) bg-(--background-neutral-light) text-(--content-neutral-medium)'>
      {url ? (
        // biome-ignore lint/performance/noImgElement: a toolbar icon (sanitised SVG or tiny raster) at 28px
        <img src={url} alt='' className='size-7 object-contain' />
      ) : (
        <Puzzle size={24} aria-hidden='true' />
      )}
    </span>
  );
}
