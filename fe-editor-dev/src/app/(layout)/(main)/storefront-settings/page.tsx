import type { Metadata } from 'next';
import StorefrontSettingsView from '@/views/storefront-settings/StorefrontSettingsView';

export const metadata: Metadata = {
  title: 'Storefront Settings',
  description: 'Configure how buyers preview and personalize products in your storefront',
};

const page = () => {
  return <StorefrontSettingsView />;
};

export default page;
