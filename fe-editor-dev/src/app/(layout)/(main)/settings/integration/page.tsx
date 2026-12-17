import type { Metadata } from 'next';
import SettingsIntegrationView from '@/views/settings/SettingsIntegrationView';

export const metadata: Metadata = {
  title: 'Setting',
  description: 'Connect your MakeIt account to Fiora AI',
};

const page = () => {
  return <SettingsIntegrationView />;
};

export default page;
