import type { Metadata } from 'next';
import CampaignView from '@/views/campaign/CampaignView';

export const metadata: Metadata = {
  title: 'Campaign',
  description: 'Campaign management',
};

export default function CampaignPage() {
  return <CampaignView />;
}
