declare module 'react-colorful' {
  import { ComponentType } from 'react';

  export interface RgbaColor {
    r: number;
    g: number;
    b: number;
    a: number;
  }

  export interface ColorPickerBaseProps<T> {
    color: T;
    onChange: (color: T) => void;
  }

  export const RgbaColorPicker: ComponentType<Partial<ColorPickerBaseProps<RgbaColor>>>;
  export const HexColorPicker: ComponentType<Partial<ColorPickerBaseProps<string>>>;
}
