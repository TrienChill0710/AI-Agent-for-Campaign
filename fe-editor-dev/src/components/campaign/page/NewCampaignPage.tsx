'use client';

import { ChevronLeft, ListChecks, LoaderCircle, Shirt } from 'lucide-react';
import { type ReactNode, useEffect } from 'react';
import { Focusable, Button as RACButton } from 'react-aria-components';
import ShopifyIcon from '@/assets/icons/shopify-2.svg';
import Button, { type ButtonColor, type ButtonVariant } from '@/components/system/Button/Button';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import type { CampaignStatus } from '@/lib/api/types.gen';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { useSidebarStore } from '@/stores/sidebarStore';
import type {
  CampaignAction,
  CampaignArtworkSelection,
  StepCardData,
} from '@/types/campaign.types';
import CampaignPreview from './CampaignPreview';
import CampaignStepCard from './CampaignStepCard';
import CampaignStepItem from './CampaignStepItem';
import CampaignTitle from './CampaignTitle';

interface ActionButtonProps {
  variant: ButtonVariant;
  color: ButtonColor;
  isDisabled: boolean;
  isPending: boolean;
  onPress: () => void;
  className?: string;
  children: ReactNode;
}

const PUBLISH_LOCKED_MESSAGE = 'Complete all 3 steps to publish';

function ActionButton({ isPending, ...props }: ActionButtonProps) {
  return (
    <Button
      {...props}
      size='medium'
      icon={isPending ? 'left' : 'none'}
      iconElement={<LoaderCircle size={16} className='animate-spin' aria-hidden />}
    />
  );
}

function StepStartButton({ onPress }: { onPress: () => void }) {
  return (
    <Button variant='fill' color='primary' size='small' className='rounded-xl!' onPress={onPress}>
      Start
    </Button>
  );
}

interface NewCampaignPageProps {
  title: string;
  onTitleChange: (title: string) => void;
  onBack: () => void;
  status?: CampaignStatus;
  isLoading?: boolean;
  isBusy?: boolean;
  pendingAction?: CampaignAction | null;
  canPublish?: boolean;
  selection: CampaignArtworkSelection | null;
  options: CampaignOption[];
  productName?: string;
  artworkCard?: StepCardData | null;
  onStartArtwork: () => void;
  onEditArtwork: () => void;
  productCard?: StepCardData | null;
  onStartProducts: () => void;
  onEditProducts: () => void;
  optionSetsCard?: StepCardData | null;
  onStartOptionSets: () => void;
  onEditOptionSets: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onUnpublish: () => void;
}

export default function NewCampaignPage({
  title,
  onTitleChange,
  onBack,
  status = 'DRAFT',
  isLoading = false,
  isBusy = false,
  pendingAction = null,
  canPublish = false,
  selection,
  options,
  productName,
  artworkCard,
  onStartArtwork,
  onEditArtwork,
  productCard,
  onStartProducts,
  onEditProducts,
  optionSetsCard,
  onStartOptionSets,
  onEditOptionSets,
  onSaveDraft,
  onPublish,
  onUnpublish,
}: NewCampaignPageProps) {
  const setSidebarVisible = useSidebarStore((s) => s.setSidebarVisible);
  const setTopNavigationVisible = useSidebarStore((s) => s.setTopNavigationVisible);
  const isReadOnly = status === 'PUBLISHED';
  const isActionDisabled = isLoading || isBusy || pendingAction != null;

  useEffect(() => {
    setSidebarVisible(false);
    setTopNavigationVisible(false);
    return () => {
      setSidebarVisible(true);
      setTopNavigationVisible(true);
    };
  }, [setSidebarVisible, setTopNavigationVisible]);

  return (
    <div className='flex h-full flex-col bg-(--background-common-canvas)'>
      <div className='flex items-center justify-between gap-3 py-4 pr-4 pl-2'>
        <div className='flex items-center gap-2'>
          <RACButton
            className='flex h-9 w-9 cursor-pointer rounded-full items-center justify-center text-(--content-neutral-medium) hover:bg-black/4'
            aria-label='Go back'
            onPress={onBack}
          >
            <ChevronLeft size={20} aria-hidden='true' />
          </RACButton>
          <h1 className='flex min-w-0 items-center'>
            <CampaignTitle
              value={title}
              onChange={onTitleChange}
              isReadOnly={isReadOnly || isLoading}
            />
          </h1>
        </div>
        <div className='flex items-center justify-end gap-3'>
          {isReadOnly ? (
            <ActionButton
              variant='outline'
              color='neutral'
              isDisabled={isActionDisabled}
              isPending={pendingAction === 'unpublish'}
              onPress={onUnpublish}
            >
              Unpublish
            </ActionButton>
          ) : (
            <>
              <ActionButton
                variant='outline'
                color='neutral'
                isDisabled={isActionDisabled}
                isPending={pendingAction === 'draft'}
                onPress={onSaveDraft}
              >
                Save as draft
              </ActionButton>
              <Tooltip content={PUBLISH_LOCKED_MESSAGE} offset={6} isDisabled={canPublish}>
                <Focusable>
                  <span className='inline-flex'>
                    <ActionButton
                      variant='fill'
                      color='primary'
                      isDisabled={isActionDisabled || !canPublish}
                      isPending={pendingAction === 'publish'}
                      className={canPublish ? undefined : 'pointer-events-none'}
                      onPress={onPublish}
                    >
                      Publish Campaign
                    </ActionButton>
                  </span>
                </Focusable>
              </Tooltip>
            </>
          )}
        </div>
      </div>

      <div className='flex min-h-0 flex-1 items-start p-4'>
        <div className='flex w-80.5 shrink-0 flex-col self-stretch overflow-x-hidden overflow-y-auto rounded-2xl border border-(--border-neutral-light) bg-(--background-common-inverse) px-4 py-6'>
          <div className='flex w-full flex-col' aria-busy={isLoading}>
            <CampaignStepItem
              status={artworkCard ? 'done' : isLoading ? 'pending' : 'active'}
              label='Step 1'
              title='Choose artwork and mockup'
              activeIcon={<Shirt size={14} aria-hidden='true' />}
              collapsible
            >
              {artworkCard ? (
                <CampaignStepCard
                  card={artworkCard}
                  onEdit={isReadOnly ? undefined : onEditArtwork}
                />
              ) : (
                !isLoading && !isReadOnly && <StepStartButton onPress={onStartArtwork} />
              )}
            </CampaignStepItem>

            <CampaignStepItem
              status={!artworkCard ? 'pending' : productCard ? 'done' : 'active'}
              label='Step 2'
              title='Link Shopify product'
              activeIcon={<ShopifyIcon />}
            >
              {artworkCard &&
                (productCard ? (
                  <CampaignStepCard
                    card={productCard}
                    onEdit={isReadOnly ? undefined : onEditProducts}
                  />
                ) : (
                  !isReadOnly && <StepStartButton onPress={onStartProducts} />
                ))}
            </CampaignStepItem>

            <CampaignStepItem
              status={!productCard ? 'pending' : optionSetsCard ? 'done' : 'active'}
              label='Step 3'
              title='Setup option sets'
              activeIcon={<ListChecks size={14} aria-hidden='true' />}
            >
              {productCard &&
                (optionSetsCard ? (
                  <CampaignStepCard
                    card={optionSetsCard}
                    onEdit={isReadOnly ? undefined : onEditOptionSets}
                  />
                ) : (
                  !isReadOnly && <StepStartButton onPress={onStartOptionSets} />
                ))}
            </CampaignStepItem>
          </div>
        </div>

        <CampaignPreview
          selection={selection}
          options={options}
          title={title}
          productName={productName}
          isComplete={Boolean(optionSetsCard)}
        />
      </div>
    </div>
  );
}
