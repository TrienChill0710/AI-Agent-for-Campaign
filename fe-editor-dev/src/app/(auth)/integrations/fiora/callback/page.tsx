import { Suspense } from 'react';
import FioraCallbackView from '@/views/auth/FioraCallbackView';

export default function FioraCallbackPage() {
  return (
    <Suspense fallback={null}>
      <FioraCallbackView />
    </Suspense>
  );
}
