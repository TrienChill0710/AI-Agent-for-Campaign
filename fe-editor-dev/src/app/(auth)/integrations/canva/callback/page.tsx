import { Suspense } from 'react';
import CanvaCallbackView from '@/views/auth/CanvaCallbackView';

export default function CanvaCallbackPage() {
  return (
    <Suspense fallback={null}>
      <CanvaCallbackView />
    </Suspense>
  );
}
