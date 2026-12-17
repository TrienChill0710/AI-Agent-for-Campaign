import type { TilePickerOption } from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerSection';
import {
  QrCornerDotStyle,
  QrCornerStyle,
  QrDotStyle,
  QrPresetIcon,
  QrShapeStyle,
} from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';

export const QR_SHAPE_OPTIONS: TilePickerOption<QrShapeStyle>[] = [
  { value: QrShapeStyle.SQUARE, label: 'Square' },
  { value: QrShapeStyle.CIRCLE, label: 'Circle' },
];

/** In the order and with the names of the design's "QR Pattern" variants. */
export const QR_DOT_OPTIONS: TilePickerOption<QrDotStyle>[] = [
  { value: QrDotStyle.SQUARE, label: 'Classic' },
  { value: QrDotStyle.ROUNDED, label: 'Rounded' },
  { value: QrDotStyle.EXTRA_ROUNDED, label: 'Soft Rounded' },
  { value: QrDotStyle.DOT, label: 'Dots' },
  { value: QrDotStyle.CLASSY, label: 'Mixed' },
  { value: QrDotStyle.CLASSY_ROUNDED, label: 'Organic' },
  { value: QrDotStyle.HORIZONTAL, label: 'Horizontal' },
  { value: QrDotStyle.VERTICAL, label: 'Vertical' },
  { value: QrDotStyle.PIXEL, label: 'Pixel' },
  { value: QrDotStyle.ANGULAR, label: 'Angular' },
  { value: QrDotStyle.STARS, label: 'Stars' },
  { value: QrDotStyle.DIAMONDS, label: 'Diamonds' },
  { value: QrDotStyle.CROSSES, label: 'Crosses' },
  { value: QrDotStyle.FLOWERS, label: 'Flowers' },
  { value: QrDotStyle.PLUS, label: 'Plus' },
  { value: QrDotStyle.ROUNDED_PLUS, label: 'Rounded Plus' },
  { value: QrDotStyle.HEARTS, label: 'Hearts' },
  { value: QrDotStyle.SPARKLES, label: 'Sparkles' },
  { value: QrDotStyle.SQUARES, label: 'Squares' },
];

/**
 * The design's "QR Corner Border" variants in order; Corner 02/03/04 are the engine's own
 * Square/Circle/Rounded. Older Leaf and Dot rings still render but are no longer offered.
 */
export const QR_CORNER_BORDER_OPTIONS: TilePickerOption<QrCornerStyle>[] = [
  { value: QrCornerStyle.CORNER_01, label: 'Corner 01' },
  { value: QrCornerStyle.SQUARE, label: 'Square' },
  { value: QrCornerStyle.CIRCLE, label: 'Circle' },
  { value: QrCornerStyle.ROUNDED, label: 'Rounded' },
  { value: QrCornerStyle.CORNER_05, label: 'Corner 05' },
  { value: QrCornerStyle.CORNER_06, label: 'Corner 06' },
  { value: QrCornerStyle.CORNER_07, label: 'Corner 07' },
  { value: QrCornerStyle.CORNER_08, label: 'Corner 08' },
  { value: QrCornerStyle.CORNER_09, label: 'Corner 09' },
  { value: QrCornerStyle.CORNER_10, label: 'Corner 10' },
  { value: QrCornerStyle.CORNER_11, label: 'Corner 11' },
  { value: QrCornerStyle.CORNER_12, label: 'Corner 12' },
  { value: QrCornerStyle.CORNER_13, label: 'Corner 13' },
  { value: QrCornerStyle.CORNER_14, label: 'Corner 14' },
  { value: QrCornerStyle.CORNER_15, label: 'Corner 15' },
  { value: QrCornerStyle.CORNER_16, label: 'Corner 16' },
];

/**
 * Plain centres first (to go back to a classic code), then the design's "Shape Icon" set in
 * its order. Older Leaf and Dot centres still render but are no longer offered.
 */
export const QR_CORNER_DOT_OPTIONS: TilePickerOption<QrCornerDotStyle>[] = [
  { value: QrCornerDotStyle.SQUARE, label: 'Square' },
  { value: QrCornerDotStyle.CIRCLE, label: 'Circle' },
  { value: QrCornerDotStyle.ROUNDED, label: 'Rounded' },
  { value: QrCornerDotStyle.STAR, label: 'Star' },
  { value: QrCornerDotStyle.BOWTIE, label: 'Bowtie' },
  { value: QrCornerDotStyle.QUATREFOIL, label: 'Quatrefoil' },
  { value: QrCornerDotStyle.ORGANIC_BURST, label: 'Organic Burst' },
  { value: QrCornerDotStyle.CRESCENT, label: 'Crescent' },
  { value: QrCornerDotStyle.SPARKLE, label: 'Sparkle' },
  { value: QrCornerDotStyle.BUTTERFLY, label: 'Butterfly' },
  { value: QrCornerDotStyle.LIGHTNING, label: 'Lightning' },
  { value: QrCornerDotStyle.EIGHT_POINT_STAR, label: 'Eight Point Star' },
  { value: QrCornerDotStyle.CROWN, label: 'Crown' },
  { value: QrCornerDotStyle.LEAF_SHAPE, label: 'Leaf' },
  { value: QrCornerDotStyle.CLOVER, label: 'Clover' },
  { value: QrCornerDotStyle.SPIKY_STAR, label: 'Spiky Star' },
  { value: QrCornerDotStyle.CLOUD, label: 'Cloud' },
  { value: QrCornerDotStyle.DROPLET, label: 'Droplet' },
  { value: QrCornerDotStyle.HEART, label: 'Heart' },
  { value: QrCornerDotStyle.RADIANT_BURST, label: 'Radiant Burst' },
  { value: QrCornerDotStyle.ARCH, label: 'Arch' },
  { value: QrCornerDotStyle.SHIELD, label: 'Shield' },
  { value: QrCornerDotStyle.DIAMOND, label: 'Diamond' },
  { value: QrCornerDotStyle.SOFT_QUATREFOIL, label: 'Soft Quatrefoil' },
  { value: QrCornerDotStyle.SOFT_BURST, label: 'Soft Burst' },
  { value: QrCornerDotStyle.PLUS, label: 'Plus' },
  { value: QrCornerDotStyle.SCALLOPED_SEAL, label: 'Scalloped Seal' },
  { value: QrCornerDotStyle.ROUNDED_DIAMOND, label: 'Rounded Diamond' },
  { value: QrCornerDotStyle.PINWHEEL, label: 'Pinwheel' },
  { value: QrCornerDotStyle.ASTERISK, label: 'Asterisk' },
  { value: QrCornerDotStyle.SCALLOP, label: 'Scallop' },
  { value: QrCornerDotStyle.PETAL, label: 'Petal' },
  { value: QrCornerDotStyle.SUNBURST, label: 'Sunburst' },
];

export const QR_PRESET_ICON_OPTIONS: TilePickerOption<QrPresetIcon>[] = [
  { value: QrPresetIcon.CIRCLE, label: 'Circle' },
  { value: QrPresetIcon.ROUNDED_SQUARE, label: 'Square' },
  { value: QrPresetIcon.HEART, label: 'Heart' },
  { value: QrPresetIcon.STAR, label: 'Star' },
];

export const QR_ICON_UPLOAD_ACCEPT = 'image/png,image/jpeg,image/webp,image/svg+xml';
