import { redirect } from 'next/navigation';
import { routesConstant } from '@/constants/router.constant';

/** Assets opens on its first category, the way the design's rail starts. */
export default function AssetsPage() {
  redirect(routesConstant.clipartLibrary);
}
