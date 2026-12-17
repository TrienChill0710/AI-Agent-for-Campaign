import boy from './assets/gender-boy.webp';
import girl from './assets/gender-girl.webp';
import light from './assets/skin-light.webp';
import tan from './assets/skin-tan.webp';
import brown from './assets/skin-brown.webp';
import dark from './assets/skin-dark.webp';
import auburn from './assets/boy-auburn.webp';
import blonde from './assets/boy-blonde.webp';
import curly from './assets/boy-curly.webp';
import swept from './assets/boy-swept.webp';
import sidePart from './assets/boy-side-part.webp';
import buns from './assets/girl-buns.webp';
import wavy from './assets/girl-wavy.webp';
import bowBun from './assets/girl-bow-bun.webp';
import pigtails from './assets/girl-pigtails.webp';

export type OptionId = 'baby-gender' | 'skin-color' | 'boy-hair' | 'girl-hair' | 'baby-name';
export type SwatchStyle = 'Image swatch' | 'Dropdown swatch' | 'Text swatch' | 'Dropdown';

type OptionBase = {
  id: OptionId;
  label: string;
  layer: string;
  prompt: string;
  shortcut: string;
  match: RegExp;
};

export type SwatchOption = OptionBase & {
  kind: 'swatch';
  swatches: { value: string; image: string }[];
  defaultIndex: number;
  style?: SwatchStyle;
  required?: boolean;
  help?: string;
};

export type NameOption = OptionBase & {
  kind: 'text';
  maxLength: number;
  help: string;
  placeholder?: string;
  capitalize?: boolean;
  allowEmoji?: boolean;
  trim?: boolean;
  multiline?: boolean;
};
export type CampaignOption = SwatchOption | NameOption;

export const nameOption: NameOption = {
  id: 'baby-name',
  label: "Baby's Name",
  layer: 'Baby name',
  prompt: "Let buyers type the baby's name. 12 characters max, English letters only, no emojis, and a space if they want it blank.",
  shortcut: 'Preview a name field',
  match: /\b(?:baby(?:'s)? name|name (?:of|for) the baby)\b|tên (?:của )?(?:em bé|bé)/i,
  maxLength: 12,
  help: "Please use standard English only and exclude emojis. If you don't want to include text, please hit a space bar.",
  kind: 'text',
};

export const genderOption: SwatchOption = {
    id: 'baby-gender', label: "Choose Baby's Gender", layer: 'Baby',
    prompt: "Let buyers choose the baby's gender", shortcut: 'Preview a gender option',
    match: /\b(?:gender|boy\s+or\s+girl|girl\s+or\s+boy)\b|giới\s+tính/i,
    kind: 'swatch', defaultIndex: 1, swatches: [{ value: 'Boy', image: boy }, { value: 'Girl', image: girl }],
};

export const options: CampaignOption[] = [
  genderOption,
  {
    id: 'skin-color', label: 'Baby skin color', layer: 'Baby skin',
    prompt: "Let buyers change the baby's skin color", shortcut: 'Preview skin color',
    match: /\bskin (?:colou?r|tone)\b|màu da/i,
    kind: 'swatch', defaultIndex: 1,
    swatches: [{ value: 'Light', image: light }, { value: 'Tan', image: tan }, { value: 'Brown', image: brown }, { value: 'Dark', image: dark }],
  },
  {
    id: 'boy-hair', label: 'Boy hair style', layer: 'Boy hair',
    prompt: "Let buyers change the boy's hair style", shortcut: 'Preview boy hair',
    match: /\bboy(?:'s)?\b.*\bhair|\bhair.*\bboy\b|tóc.*(?:bé trai|con trai)/i,
    kind: 'swatch', defaultIndex: 1,
    swatches: [{ value: 'Auburn', image: auburn }, { value: 'Blonde', image: blonde }, { value: 'Curly', image: curly },
      { value: 'Swept', image: swept }, { value: 'Side part', image: sidePart }],
  },
  {
    id: 'girl-hair', label: 'Girl hair style', layer: 'Girl hair',
    prompt: "Let buyers change the girl's hair style", shortcut: 'Preview girl hair',
    match: /\bgirl(?:'s)?\b.*\bhair|\bhair.*\bgirl\b|tóc.*(?:bé gái|con gái)/i,
    kind: 'swatch', defaultIndex: 1,
    swatches: [{ value: 'Buns', image: buns }, { value: 'Wavy', image: wavy },
      { value: 'Bow bun', image: bowBun }, { value: 'Pigtails', image: pigtails }],
  },
  nameOption,
];


export function initialValue(option: CampaignOption) {
  return option.kind === 'swatch' ? option.swatches[option.defaultIndex]?.value ?? '' : '';
}
