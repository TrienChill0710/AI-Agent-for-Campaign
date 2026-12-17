import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findSystemComponent, SYSTEM_COMPONENTS } from '@/views/system/registry';
import SystemComponentView from '@/views/system/SystemComponentView';

interface PageProps {
  params: Promise<{ component: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return SYSTEM_COMPONENTS.map((component) => ({ component: component.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { component: slug } = await params;
  const component = findSystemComponent(slug);
  if (!component) return {};
  return { title: `${component.name} — System Components`, description: component.description };
}

export default async function SystemComponentPage({ params }: PageProps) {
  const { component: slug } = await params;
  const component = findSystemComponent(slug);
  if (!component) notFound();
  return <SystemComponentView component={component} />;
}
