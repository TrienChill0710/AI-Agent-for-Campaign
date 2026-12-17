'use client';

import Image from 'next/image';
import AppEmbedBanner from '@/components/home/AppEmbedBanner';
import TutorialCard from '@/components/home/TutorialCard';
import TutorialCarousel from '@/components/home/TutorialCarousel';
import WorkflowShowcase from '@/components/home/WorkflowShowcase';
import { HOME_IMAGE, TUTORIALS } from '@/constants/home.constant';
import { routesConstant } from '@/constants/router.constant';

const YOUTUBE_HANDLE = '';

const YOUTUBE_CHANNEL_URL = YOUTUBE_HANDLE
  ? `https://www.youtube.com/${YOUTUBE_HANDLE}/shorts`
  : 'https://www.youtube.com/';

function openShopifyThemeEditor() {
  const url = routesConstant.dashBoardShopify;
  if (!url) return;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export default function HomeView() {
  return (
    <div className='mx-auto flex h-full flex-col overflow-y-auto bg-(--background-common-surface)'>
      <div className='mx-auto flex w-full max-w-(--width-home-content) flex-col gap-16 px-6 pb-6'>
        <section className='flex flex-col gap-8'>
          <hgroup className='mx-auto flex w-(--width-home-hero-title) flex-col items-center gap-4 text-center'>
            <p
              className='w-full bg-[radial-gradient(37.5%_110%_at_54.8%_82.5%,var(--base-primary-500)_30%,var(--base-primary-300)_100%)] bg-clip-text font-["Publico_Text",Georgia,serif] text-4xl/10 font-semibold tracking-(--tracking-display-tight) text-transparent italic' // design-allow-arbitrary: gradient radial + font tieu de hero
            >
              Your all-in-one
            </p>
            <h1 className='t36-semibold tracking-(--tracking-display-tight) text-(--content-neutral-strong)'>
              Personalized POD Workstation
            </h1>
          </hgroup>

          <WorkflowShowcase />

          <AppEmbedBanner onEnable={openShopifyThemeEditor} />
        </section>

        <section className='flex flex-col gap-8'>
          <h2 className='t30-semibold tracking-normal text-(--content-neutral-strong)'>
            Master MakeIt
          </h2>

          <TutorialCarousel>
            <a
              href={YOUTUBE_CHANNEL_URL}
              target='_blank'
              rel='noopener noreferrer'
              data-theme='light'
              className='relative flex aspect-[9/16] w-70 shrink-0 flex-col justify-end overflow-hidden rounded-2xl bg-(--background-neutral-light)'
            >
              <Image
                src={HOME_IMAGE.youtubePromo}
                alt=''
                fill
                sizes='280px'
                className='object-cover'
              />
              <div className='relative flex flex-col gap-3 p-4'>
                <p className='t18-semibold tracking-normal text-(--content-others-inverse)'>
                  Master MakeIt just by watching videos on our channel!
                </p>
                <span className='flex w-fit items-center gap-2 rounded-xl bg-(--background-common-surface) px-4 py-2.5 t14-bold text-(--content-primary-strong)'>
                  <YoutubeMark />
                  Youtube
                </span>
              </div>
            </a>

            {TUTORIALS.map((tutorial) => (
              <TutorialCard key={tutorial.id} tutorial={tutorial} />
            ))}
          </TutorialCarousel>
        </section>
      </div>
    </div>
  );
}

function YoutubeMark() {
  return (
    <svg width='20' height='14' viewBox='0 0 20 14' fill='none' aria-hidden>
      <title>YouTube</title>
      <path
        d='M19.6 2.2A2.5 2.5 0 0 0 17.8.4C16.2 0 10 0 10 0S3.8 0 2.2.4A2.5 2.5 0 0 0 .4 2.2C0 3.8 0 7 0 7s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8C20 10.2 20 7 20 7s0-3.2-.4-4.8Z'
        fill='#FF0000'
      />
      <path d='M8 10V4l5.2 3L8 10Z' fill='#fff' />
    </svg>
  );
}
