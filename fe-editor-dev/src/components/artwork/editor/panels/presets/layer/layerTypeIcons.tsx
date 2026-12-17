import type React from 'react';
import CharacterIcon from '@/assets/icons/layer/character.svg';
import CrosswordIcon from '@/assets/icons/layer/crossword.svg';
import GroupIcon from '@/assets/icons/layer/group.svg';
import ImageIcon from '@/assets/icons/layer/image.svg';
import LayoutIcon from '@/assets/icons/layer/layout.svg';
import MaskIcon from '@/assets/icons/layer/mask.svg';
import PlaceholderIcon from '@/assets/icons/layer/placeholder.svg';
import SpotifyIcon from '@/assets/icons/layer/spotify.svg';
import StarMapIcon from '@/assets/icons/layer/starmap.svg';
import TextIcon from '@/assets/icons/layer/text.svg';
import VectorIcon from '@/assets/icons/layer/vector.svg';
import UnknownIcon from '@/assets/icons/square-dashed-mouse-pointer.svg';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';

export type LayerTypeIconKind =
  | 'group'
  | 'component'
  | 'character'
  | 'image'
  | 'vector'
  | 'text'
  | 'mask'
  | 'crossword'
  | 'layout'
  | 'starmap'
  | 'placeholder'
  | 'spotify'
  | 'unknown';

type IconComponent = React.FC<React.SVGProps<SVGSVGElement>>;

const ICONS: Record<LayerTypeIconKind, { Icon: IconComponent; box: number }> = {
  group: { Icon: GroupIcon, box: 18 },
  component: { Icon: GroupIcon, box: 18 },
  character: { Icon: CharacterIcon, box: 12 },
  image: { Icon: ImageIcon, box: 12 },
  vector: { Icon: VectorIcon, box: 12 },
  text: { Icon: TextIcon, box: 12 },
  mask: { Icon: MaskIcon, box: 12 },
  crossword: { Icon: CrosswordIcon, box: 12 },
  layout: { Icon: LayoutIcon, box: 12 },
  starmap: { Icon: StarMapIcon, box: 12 },
  placeholder: { Icon: PlaceholderIcon, box: 12 },
  spotify: { Icon: SpotifyIcon, box: 12 },
  unknown: { Icon: UnknownIcon, box: 16 },
};

export function resolveLayerTypeIconKind(layer: ArtworkPersistedLayer): LayerTypeIconKind {
  const record = layer as Record<string, unknown>;
  const type = String(layer.type ?? '').toUpperCase();
  const config = (record.config ?? {}) as Record<string, unknown>;
  switch (type) {
    case 'TEXT':
    case 'FONT':
      return 'text';
    case 'IMAGE':
    case 'CLIPART':
      return config.placeholder === true ? 'placeholder' : 'image';
    case 'VECTOR':
      return config.placeholder === true ? 'placeholder' : 'vector';
    case 'MASK':
      return 'mask';
    case 'OBJECT':
      return record.objectRole === 'mask' ? 'mask' : 'group';
    case 'STARMAP':
      return 'starmap';
    case 'CROSSWORD':
    case 'PATTERN':
      return 'crossword';
    case 'SPOTIFY':
      return 'spotify';
    case 'CHARACTER':
      return 'character';
    case 'BACKGROUND':
    case 'PRINT_AREA':
      return 'layout';
    default:
      return 'unknown';
  }
}

export function LayerTypeIcon({
  kind,
  className,
  size = 12,
}: {
  kind: LayerTypeIconKind;
  className?: string;
  size?: number;
}): React.ReactElement {
  const { Icon, box } = ICONS[kind];
  return (
    <Icon
      width={size}
      height={size}
      viewBox={`0 0 ${box} ${box}`}
      className={className}
      aria-hidden='true'
    />
  );
}
