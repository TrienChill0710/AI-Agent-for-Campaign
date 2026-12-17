import dayjs from 'dayjs';
import { PRODUCT_MODIFIED_FORMAT } from '@/constants/campaign.constants';
import type {
  CampaignDetailProductDto,
  ShopifyProductDto,
  ShopifyProductVariantProductDto,
} from '@/lib/api/types.gen';
import type {
  CampaignProduct,
  ProductStatus,
  ProductVariant,
  ProductVariantsData,
} from '@/types/campaign.types';

export const legacyResourceIdOf = (gid: string) => gid.slice(gid.lastIndexOf('/') + 1);

const toProductStatus = (status: string): ProductStatus =>
  status.toLowerCase() === 'draft' ? 'draft' : 'active';

export const toCampaignProduct = (dto: ShopifyProductDto): CampaignProduct => ({
  id: dto.id,
  legacyResourceId: dto.legacyResourceId,
  name: dto.title,
  thumbnail: dto.thumbnailUrl,
  status: toProductStatus(dto.status),
  updatedAt: dto.updatedAt || null,
  isSelectable: dto.isSelectable,
});

export const savedCampaignProduct = (dto: CampaignDetailProductDto): CampaignProduct => ({
  id: dto.productGid,
  legacyResourceId: legacyResourceIdOf(dto.productGid),
  name: dto.title ?? '',
  thumbnail: dto.thumbnailUrl,
  status: 'active',
  updatedAt: null,
  isSelectable: true,
});

export const formatProductModified = (updatedAt: string | null) =>
  updatedAt ? dayjs(updatedAt).format(PRODUCT_MODIFIED_FORMAT) : '--';

export function mergeProductVariantPages(
  pages: ShopifyProductVariantProductDto[][],
): ShopifyProductVariantProductDto[] {
  const byProduct = new Map<string, ShopifyProductVariantProductDto>();
  for (const page of pages) {
    for (const product of page) {
      const existing = byProduct.get(product.productGid);
      if (existing) {
        existing.variants = [...existing.variants, ...product.variants];
      } else {
        byProduct.set(product.productGid, { ...product, variants: [...product.variants] });
      }
    }
  }
  return [...byProduct.values()];
}

export function toProductVariantsData(dto: ShopifyProductVariantProductDto): ProductVariantsData {
  const valuesByDimension = new Map<string, string[]>(
    [...dto.options].sort((a, b) => a.position - b.position).map((option) => [option.name, []]),
  );

  const variants: ProductVariant[] = [...dto.variants]
    .sort((a, b) => a.position - b.position)
    .map((variant) => {
      const options: Record<string, string> = {};
      for (const selected of variant.selectedOptions) {
        options[selected.name] = selected.value;
        const values = valuesByDimension.get(selected.name);
        if (!values) valuesByDimension.set(selected.name, [selected.value]);
        else if (!values.includes(selected.value)) values.push(selected.value);
      }
      return {
        id: variant.variantGid,
        productId: dto.productGid,
        sku: variant.sku ?? '',
        position: variant.position,
        options,
      };
    });

  return {
    productId: dto.productGid,
    title: dto.title,
    dimensions: [...valuesByDimension].map(([name, values]) => ({ name, values })),
    variants,
  };
}
