import { QrIconFrame as F } from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import type { TilePickerOption } from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerSection';

/** The crop dialog's "Select frame" list, in the design's order. */
export const QR_ICON_FRAME_OPTIONS: TilePickerOption<F>[] = [
  { value: F.SQUARE, label: 'Square' },
  { value: F.SQUIRCLE, label: 'Squircle' },
  { value: F.CIRCLE, label: 'Circle' },
  { value: F.BADGE, label: 'Badge' },
  { value: F.OCTAGON, label: 'Octagon' },
  { value: F.HEXAGON, label: 'Hexagon' },
  { value: F.HEART, label: 'Heart' },
  { value: F.DIAMOND, label: 'Diamond' },
  { value: F.CLUB, label: 'Club' },
  { value: F.STAR, label: 'Star' },
  { value: F.CLOUD, label: 'Cloud' },
  { value: F.FLOWER, label: 'Flower' },
  { value: F.CLOVER, label: 'Clover' },
  { value: F.SHIELD, label: 'Shield' },
  { value: F.ARCH, label: 'Arch' },
  { value: F.TRIANGLE, label: 'Triangle' },
  { value: F.PENTAGON, label: 'Pentagon' },
  { value: F.SCALLOP, label: 'Scallop' },
  { value: F.BURST, label: 'Burst' },
  { value: F.CROSS, label: 'Cross' },
  { value: F.MOON, label: 'Moon' },
  { value: F.DROP, label: 'Drop' },
  { value: F.LEAF, label: 'Leaf' },
  { value: F.BOWTIE, label: 'Bowtie' },
  { value: F.SPARKLE, label: 'Sparkle' },
  { value: F.CROWN, label: 'Crown' },
  { value: F.TICKET, label: 'Ticket' },
];
