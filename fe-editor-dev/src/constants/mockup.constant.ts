import { MockupCategory } from '@/enums/mockup.enum';

export const TEMPLATE_CATEGORIES: { id: MockupCategory; label: string }[] = [
  { id: MockupCategory.MENS_CLOTHING, label: "Men's clothing" },
  { id: MockupCategory.WOMENS_CLOTHING, label: "Women's clothing" },
  { id: MockupCategory.KIDS_CLOTHING, label: "Kid's clothing" },
  { id: MockupCategory.ACCESSORIES, label: 'Accessories' },
  { id: MockupCategory.HOME_LIVING, label: 'Home & Living' },
];
