import type { Metadata } from 'next';
import HomeView from '@/views/HomeView';

export const metadata: Metadata = {
  title: 'Home Page',
  description: 'Home Page',
};

//TODO: Fix this later
type HomePageSearchParams = any;

export default function HomePage(_props: HomePageSearchParams) {
  return <HomeView />;
}
