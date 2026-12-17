import type { Metadata } from 'next';
import MockupView from '@/views/mockup/MockupView';

export const metadata: Metadata = {
  title: 'Mockup',
  description: 'Mockup',
};

//TODO: WILL FIX IT LATER
type MockupPageSearchParams = any;

export default function MockupPage(_props: MockupPageSearchParams) {
  return <MockupView />;
}
