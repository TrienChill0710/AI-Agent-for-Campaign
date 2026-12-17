import type { Metadata } from 'next';
import CampaignView from '@/views/campaign/CampaignView';

interface PageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: 'Campaign',
  description: 'Campaign management',
};

export default async function CampaignDetailPage({ params }: PageProps) {
  const { id } = await params;
  return <CampaignView campaignId={id} />;
}
