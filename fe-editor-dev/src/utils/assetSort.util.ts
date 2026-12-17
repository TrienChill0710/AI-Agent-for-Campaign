import { Order } from '@/lib/api/types.gen';

export function assetSortQuery(sortBy: string) {
  switch (sortBy) {
    case 'name_asc':
      return { orderBy: 'name', orderDirection: Order.ASC };
    case 'name_desc':
      return { orderBy: 'name', orderDirection: Order.DESC };
    case 'recently_created':
      return { orderBy: 'createdAt', orderDirection: Order.DESC };
    case 'recently_updated':
      return { orderBy: 'updatedAt', orderDirection: Order.DESC };
    case 'number_of_items':
      return { orderBy: 'numberOfItems', orderDirection: Order.DESC };
    default:
      return {};
  }
}
