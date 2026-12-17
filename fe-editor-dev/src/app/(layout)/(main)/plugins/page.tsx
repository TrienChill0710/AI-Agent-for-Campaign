import type { Metadata } from 'next';
import PluginsView from '@/views/plugins/PluginsView';

export const metadata: Metadata = {
  title: 'Plugins',
  description: "See your shop's plugins, request a new one, or upload a version",
};

const page = () => {
  return <PluginsView />;
};

export default page;
