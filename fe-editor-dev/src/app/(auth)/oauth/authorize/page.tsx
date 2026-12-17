import { Suspense } from 'react';
import PartnerAuthorizeView from '@/views/auth/PartnerAuthorizeView';

export default function PartnerAuthorizePage() {
  return (
    <Suspense fallback={null}>
      <PartnerAuthorizeView />
    </Suspense>
  );
}
