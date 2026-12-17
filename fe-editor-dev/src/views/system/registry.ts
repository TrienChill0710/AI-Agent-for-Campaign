import routers from '@/constants/router.constant';

export const SYSTEM_GROUPS = [
  'Actions',
  'Inputs',
  'Date & Time',
  'Navigation',
  'Overlays',
  'Data display',
  'Typography',
] as const;

export type SystemGroup = (typeof SYSTEM_GROUPS)[number];

export interface SystemComponentMeta {
  slug: string;
  name: string;
  group: SystemGroup;
  description: string;
  importStatement: string;
}

export const SYSTEM_COMPONENTS: SystemComponentMeta[] = [
  {
    slug: 'button',
    name: 'Button',
    group: 'Actions',
    description: 'The standard action trigger, in fill, outline and ghost variants.',
    importStatement: "import Button from '@/components/system/Button/Button';",
  },
  {
    slug: 'icon-button',
    name: 'IconButton',
    group: 'Actions',
    description: 'A square, icon-only action. Always needs an accessible name.',
    importStatement: "import IconButton from '@/components/system/IconButton/IconButton';",
  },
  {
    slug: 'add-image-button',
    name: 'AddImageButton',
    group: 'Actions',
    description: 'The outlined tile that opens an image picker or upload flow.',
    importStatement:
      "import AddImageButton from '@/components/system/AddImageButton/AddImageButton';",
  },
  {
    slug: 'toolbar-item',
    name: 'ToolbarItem',
    group: 'Actions',
    description:
      'A compact icon toggle for editor toolbars, in two sizes with selected and disabled states.',
    importStatement: "import ToolbarItem from '@/components/system/ToolbarItem/ToolbarItem';",
  },
  {
    slug: 'text-field',
    name: 'TextField',
    group: 'Inputs',
    description: 'A single-line text input with label, helper text and validation.',
    importStatement: "import TextField from '@/components/system/TextField/TextField';",
  },
  {
    slug: 'text-area',
    name: 'TextArea',
    group: 'Inputs',
    description: 'A multi-line text input for longer free-form content.',
    importStatement: "import TextArea from '@/components/system/TextArea/TextArea';",
  },
  {
    slug: 'title-field',
    name: 'TitleField',
    group: 'Inputs',
    description: 'An inline-editable title, used for naming documents in place.',
    importStatement: "import TitleField from '@/components/system/TitleField/TitleField';",
  },
  {
    slug: 'search-field',
    name: 'SearchField',
    group: 'Inputs',
    description: 'A text input tuned for search, with a clear button.',
    importStatement: "import SearchField from '@/components/system/SearchField/SearchField';",
  },
  {
    slug: 'select',
    name: 'Select',
    group: 'Inputs',
    description: 'A dropdown for picking one option from a list.',
    importStatement: "import Select, { SelectItem } from '@/components/system/Select/Select';",
  },
  {
    slug: 'checkbox',
    name: 'Checkbox',
    group: 'Inputs',
    description: 'A binary or indeterminate choice, alone or in a group.',
    importStatement:
      "import Checkbox, { CheckboxGroup } from '@/components/system/Checkbox/Checkbox';",
  },
  {
    slug: 'radio-group',
    name: 'RadioGroup',
    group: 'Inputs',
    description: 'A set of mutually exclusive options.',
    importStatement:
      "import RadioGroup, { Radio } from '@/components/system/RadioGroup/RadioGroup';",
  },
  {
    slug: 'toggle',
    name: 'Toggle',
    group: 'Inputs',
    description: 'An on/off switch that takes effect immediately.',
    importStatement: "import Toggle from '@/components/system/Toggle/Toggle';",
  },
  {
    slug: 'slider',
    name: 'Slider',
    group: 'Inputs',
    description: 'A draggable control for picking a number within a range.',
    importStatement: "import Slider from '@/components/system/Slider/Slider';",
  },
  {
    slug: 'color-picker',
    name: 'ColorPicker',
    group: 'Inputs',
    description: 'A colour input with area, sliders and swatches.',
    importStatement: "import ColorPicker from '@/components/system/ColorPicker/ColorPicker';",
  },
  {
    slug: 'calendar',
    name: 'Calendar',
    group: 'Date & Time',
    description: 'A month grid for picking a single date.',
    importStatement: "import Calendar from '@/components/system/Calendar/Calendar';",
  },
  {
    slug: 'range-calendar',
    name: 'RangeCalendar',
    group: 'Date & Time',
    description: 'A month grid for picking a start and end date.',
    importStatement: "import RangeCalendar from '@/components/system/RangeCalendar/RangeCalendar';",
  },
  {
    slug: 'date-field',
    name: 'DateField',
    group: 'Date & Time',
    description: 'A segmented keyboard input for a date.',
    importStatement: "import DateField from '@/components/system/DateField/DateField';",
  },
  {
    slug: 'date-picker',
    name: 'DatePicker',
    group: 'Date & Time',
    description: 'A date field paired with a calendar popover.',
    importStatement: "import DatePicker from '@/components/system/DatePicker/DatePicker';",
  },
  {
    slug: 'time-field',
    name: 'TimeField',
    group: 'Date & Time',
    description: 'A segmented keyboard input for a time of day.',
    importStatement: "import TimeField from '@/components/system/TimeField/TimeField';",
  },
  {
    slug: 'tabs',
    name: 'Tabs',
    group: 'Navigation',
    description: 'Tabs on a track that switch between panels of related content.',
    importStatement:
      "import Tabs, { MITab, MITabList, MITabPanel } from '@/components/system/Tabs/Tabs';",
  },
  {
    slug: 'pill-tab',
    name: 'PillTab',
    group: 'Navigation',
    description: 'Pill-shaped tabs for filtering or switching a view.',
    importStatement: "import PillTab from '@/components/system/PillTab/PillTab';",
  },
  {
    slug: 'segmented-tab',
    name: 'SegmentedTab',
    group: 'Navigation',
    description: 'A segmented control for a small set of exclusive views.',
    importStatement: "import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';",
  },
  {
    slug: 'breadcrumbs',
    name: 'Breadcrumbs',
    group: 'Navigation',
    description: 'The trail of parent pages leading to the current one.',
    importStatement:
      "import { BreadcrumbItem, Breadcrumbs } from '@/components/system/Breadcrumbs/Breadcrumbs';",
  },
  {
    slug: 'menu',
    name: 'Menu',
    group: 'Navigation',
    description:
      'A list of actions opened from a trigger, with sections, separators and selection.',
    importStatement: "import Menu, { MenuItem, MenuTrigger } from '@/components/system/Menu/Menu';",
  },
  {
    slug: 'dialog',
    name: 'Dialog',
    group: 'Overlays',
    description: 'A modal window that interrupts the page for a focused task.',
    importStatement: "import Dialog from '@/components/system/Dialog/Dialog';",
  },
  {
    slug: 'popover',
    name: 'Popover',
    group: 'Overlays',
    description: 'A floating panel anchored to a trigger.',
    importStatement: "import Popover from '@/components/system/Popover/Popover';",
  },
  {
    slug: 'tooltip',
    name: 'Tooltip',
    group: 'Overlays',
    description: 'A short hint shown on hover or keyboard focus.',
    importStatement: "import Tooltip from '@/components/system/Tooltip/Tooltip';",
  },
  {
    slug: 'tooltip-text',
    name: 'TooltipText',
    group: 'Overlays',
    description: 'Text that reveals its full content in a tooltip when truncated.',
    importStatement: "import TooltipText from '@/components/system/TooltipText/TooltipText';",
  },
  {
    slug: 'toast',
    name: 'Toast',
    group: 'Overlays',
    description: 'A transient message confirming an action or reporting a problem.',
    importStatement: "import toast from '@/components/system/Toast/Toast';",
  },
  {
    slug: 'avatar',
    name: 'Avatar',
    group: 'Data display',
    description: 'A person or shop, shown as an image or initials.',
    importStatement: "import Avatar, { AvatarGroup } from '@/components/system/Avatar/Avatar';",
  },
  {
    slug: 'badge',
    name: 'Badge',
    group: 'Data display',
    description: 'A small status label.',
    importStatement: "import Badge from '@/components/system/Badge/Badge';",
  },
  {
    slug: 'kbd',
    name: 'Kbd',
    group: 'Data display',
    description: 'A keyboard key or shortcut.',
    importStatement: "import Kbd from '@/components/system/Kbd/Kbd';",
  },
  {
    slug: 'list-box',
    name: 'ListBox',
    group: 'Data display',
    description: 'A selectable list of options, with optional sections.',
    importStatement:
      "import ListBox, { ListBoxItem, ListBoxSection } from '@/components/system/ListBox/ListBox';",
  },
  {
    slug: 'text',
    name: 'Text',
    group: 'Typography',
    description: 'The typography primitive: size, weight and colour from tokens.',
    importStatement: "import Text from '@/components/system/Text';",
  },
];

export const getSystemComponentHref = (slug: string) => `${routers.system.router}/${slug}`;

export const findSystemComponent = (slug: string) =>
  SYSTEM_COMPONENTS.find((component) => component.slug === slug);
