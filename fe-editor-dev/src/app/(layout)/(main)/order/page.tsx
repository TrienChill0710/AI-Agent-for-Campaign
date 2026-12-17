import type { Metadata } from 'next';
import ListOrderView from '@/views/order/ListOrderView';

export const metadata: Metadata = {
  title: 'List Order',
  description: 'List Order',
};
const page = () => {
  return <ListOrderView />;
};

export default page;
