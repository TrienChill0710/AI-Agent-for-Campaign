import order1 from '@/assets/images/order/order1.png';
import order2 from '@/assets/images/order/order2.png';
import type { ProductOption } from '@/components/order/ProductOptions';

const SAMPLE_OPTIONS: ProductOption[] = [
  { label: 'Version Auswählen', value: '2' },
  { label: 'Anzahl Der Familienmitglieder', value: '4' },
  { label: 'ffff', value: 'Mistery Heart' },
  { label: 'fff', value: 'Schwarz (#000000)' },
  { label: 'Familienname Eingeben', value: 'Mitterhuber' },
  { label: 'jjjj', value: 'Minion Pro' },
  { label: 'ggg', value: 'Schwarz (#000000)' },
  { label: 'Jahr Eingeben', value: '2025' },
  { label: 'hhh', value: 'Roboto' },
  { label: 'jjj', value: 'Schwarz (#000000)' },
  { label: 'Name Des 1. Mitglieds', value: 'Christian' },
  { label: 'Name Des 2. Mitglieds', value: 'Sandra' },
  { label: 'Name Des 3. Mitglieds', value: 'Julia Alana' },
  { label: 'Name Des 4. Mitglieds', value: 'Florian Michael' },
  { label: 'Name Des 4. Mitglieds', value: 'Florian Michael' },
  { label: 'Name Des 4. Mitglieds', value: 'Florian Michael' },
  { label: 'Name Des 4. Mitglieds', value: 'Florian Michael' },
  { label: 'Name Des 4. Mitglieds', value: 'Florian Michael' },
  { label: 'Name Des 4. Mitglieds', value: 'Florian Michael' },
];

export const SAMPLE_ORDER_ITEMS = [
  {
    id: '1',
    title:
      'Custom T-Shirt - The Band To Papa Papa Lion - Custom Grandfather Gift, Personalized Dad Gift, Customisable Grandpa Tee Shirt',
    printFiles: [
      {
        images: [order1.src, order2.src],
        options: SAMPLE_OPTIONS,
      },
      {
        images: [order2.src],
        options: SAMPLE_OPTIONS,
      },
    ],
    campaign: {
      name: "Best Cat Dad Ever - Personalized Father's Day Gift | Premium Cotton T-Shirt: Classic Tee / White",
      sku: 'TSG64000',
      productType: 'T-Shirt',
    },
  },
  {
    id: '2',
    title:
      'Custom T-Shirt - The Band To Papa Papa Lion - Custom Grandfather Gift, Personalized Dad Gift, Customisable Grandpa Tee Shirt',
    printFiles: [
      {
        images: [order2.src, order2.src],
        options: SAMPLE_OPTIONS,
      },
    ],
    campaign: {
      name: "Best Cat Dad Ever - Personalized Father's Day Gift | Premium Cotton T-Shirt: Classic Tee / White",
      sku: 'TSG64000',
      productType: 'T-Shirt',
    },
  },
];
