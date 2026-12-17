import type { Metadata } from 'next';
import ClipartLibraryView from '@/views/library/ClipartLibraryView';
export const metadata: Metadata = {
  title: 'Library',
  description: 'Library',
};

export default function ClipartLibraryPage() {
  return <ClipartLibraryView />;
}
