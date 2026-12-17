import { redirect } from 'next/navigation';
import { getSystemComponentHref, SYSTEM_COMPONENTS } from '@/views/system/registry';

export default function SystemPage() {
  redirect(getSystemComponentHref(SYSTEM_COMPONENTS[0].slug));
}
