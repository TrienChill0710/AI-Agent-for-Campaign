'use client';

import { useRouter } from 'next/navigation';
import { routesConstant } from '@/constants/router.constant';

export function useMockupCardActions() {
  const router = useRouter();

  const openEditor = (id: string) => {
    router.push(routesConstant.editorMockup(id));
  };

  return { openEditor };
}
