export type PersonalizeColorCollection = {
  id: string;
  name: string;
  colors: string[];
};

export const PERSONALIZE_COLOR_COLLECTIONS: PersonalizeColorCollection[] = [
  { id: 'nike', name: 'Nike', colors: ['#17c964', '#faa0bf', '#99c7fb', '#99c7fb'] },
  { id: 'adidas', name: 'Adidas', colors: ['#f5a524', '#c4841d', '#fbdba7', '#fbdba7'] },
  { id: 'coca', name: 'Coca', colors: ['#17c964', '#12a150', '#a2e9c1', '#74dfa2'] },
  { id: 'kfc', name: 'KFC', colors: ['#f7acd5', '#faa0bf', '#f7acd5', '#fbd5ea'] },
  { id: 'pepsi', name: 'Pepsi', colors: ['#99c7fb', '#3f8cf0', '#c9e0fd', '#e6f0fe'] },
  { id: 'starbucks', name: 'Starbucks', colors: ['#12a150', '#0b6e37', '#74dfa2', '#a2e9c1'] },
];

export function findPersonalizeColorCollection(
  id: string | undefined,
): PersonalizeColorCollection | undefined {
  if (!id) return undefined;
  return PERSONALIZE_COLOR_COLLECTIONS.find((collection) => collection.id === id);
}
