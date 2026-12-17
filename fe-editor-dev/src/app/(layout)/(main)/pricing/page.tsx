import type { Metadata } from 'next';
import PricingView from '@/views/pricing/PricingView';

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Review your plan usage and estimate your monthly cost',
};

const page = () => {
  return <PricingView />;
};

export default page;
