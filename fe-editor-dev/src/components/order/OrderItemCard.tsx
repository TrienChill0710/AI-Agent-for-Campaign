'use client';

import { ExternalLink } from 'lucide-react';
import ProductImagePreview from './ProductImagePreview';
import ProductOptions, { type ProductOption } from './ProductOptions';

interface CampaignInfo {
  name: string;
  sku: string;
  productType: string;
}

interface PrintFileSection {
  images: string[];
  options: ProductOption[];
}

interface OrderItemCardProps {
  title: string;
  printFiles: PrintFileSection[];
  campaign?: CampaignInfo;
  onDownloadPrintFile?: (url: string) => void;
  onRegeneratePrintFile?: () => void;
}

export default function OrderItemCard({
  title,
  printFiles,
  campaign,
  onDownloadPrintFile,
  onRegeneratePrintFile,
}: OrderItemCardProps) {
  return (
    <article className='bg-(--background-common-surface) rounded-2xl p-6 shadow-sm'>
      <h3 className='font-semibold text-base mb-4 text-(--content-neutral-strong)'>{title}</h3>

      <div className='flex flex-col gap-6'>
        {printFiles.map((printFile, index) => (
          <div key={index}>
            <span className='block t14-regular text-(--content-neutral-medium) mb-4'>
              Print file
            </span>
            <div className='flex gap-6'>
              <ProductImagePreview
                images={printFile.images}
                onDownload={onDownloadPrintFile}
                onRegenerate={onRegeneratePrintFile}
              />
              <div className='flex-1'>
                <ProductOptions options={printFile.options} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {campaign && (
        <div className='mt-6 bg-(--background-common-canvas) rounded-2xl p-5'>
          <p className='text-sm text-(--content-neutral-medium) mb-2'>Campaign</p>
          <div className='flex items-center gap-2'>
            <a
              href='#'
              className='text-sm font-medium text-(--content-primary-default)! cursor-pointer hover:underline'
            >
              {campaign.name}
            </a>
            <ExternalLink size={20} className='text-(--content-primary-default)' />
          </div>

          <div className='mt-4 grid grid-cols-2 gap-4 text-sm'>
            <div>
              <p className='text-(--content-neutral-medium)'>SKU</p>
              <p className='font-medium text-(--content-neutral-strong) mt-1'>{campaign.sku}</p>
            </div>
            <div>
              <p className='text-(--content-neutral-medium)'>Product Type</p>
              <p className='font-medium text-(--content-neutral-strong) mt-1'>
                {campaign.productType}
              </p>
            </div>
            <div>
              <p className='text-(--content-neutral-medium)'>Variants</p>
              <p className='font-medium text-(--content-neutral-strong) truncate mt-1'>
                Classic Tee / White Classic Tee Classic Tee / White Classic Tee
              </p>
            </div>
            <div>
              <p className='text-(--content-neutral-medium)'>Collections</p>
              <p className='font-medium text-(--content-neutral-strong) mt-1'>T-Shirt</p>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
