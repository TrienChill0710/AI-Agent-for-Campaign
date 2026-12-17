import type { Metadata } from 'next';
import MockupEditorLoader from '@/views/mockup/MockupEditorLoader';

export const metadata: Metadata = {
  title: 'Editor - Mockup',
  description: 'Mockup Editor Page',
};
//TODO: WILL FIX IT LATER
type EditorLayoutProps = any;

export default function MockupPage(_props: EditorLayoutProps) {
  return <MockupEditorLoader />;
}
