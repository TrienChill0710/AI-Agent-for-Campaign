import Image from 'next/image';
import { FIORA_INTRO_CARDS, FIORA_LEARN_MORE_URL } from '@/constants/fiora.constant';

const TONE_BG = {
  primary: 'bg-(--background-primary-subtle)',
  info: 'bg-(--background-info-subtle)',
  success: 'bg-(--background-success-subtle)',
} as const;

/** Intro block when Not connected (spec P05 §4.1, Figma 364:15364). */
export default function FioraIntro() {
  return (
    <section aria-labelledby='fiora-intro-title' className='flex flex-col gap-6'>
      <div className='flex items-center justify-between gap-4'>
        <h3 id='fiora-intro-title' className='m-0 t20-semibold text-(--content-neutral-strong)'>
          Power Your POD Creativity with Fiora
        </h3>
        <a
          href={FIORA_LEARN_MORE_URL}
          target='_blank'
          rel='noopener noreferrer'
          className='t14-medium rounded-xl p-0.5 text-(--content-primary-default) hover:underline'
        >
          Learn more<span className='sr-only'> about Fiora for MakeIt</span>
        </a>
      </div>
      <ul className='m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-3'>
        {FIORA_INTRO_CARDS.map((card, index) => (
          <li
            key={card.title.join(' ')}
            className={`flex flex-col items-center gap-6 rounded-2xl px-4 py-8 text-center ${TONE_BG[card.tone]}`}
          >
            <p className='m-0 t20-display text-(--content-neutral-strong)'>
              {card.title[0]}
              <br />
              {card.title[1]}
            </p>
            {/* Figma crops the middle card's square art to a 215×110 band. */}
            <Image
              src={card.image}
              alt=''
              aria-hidden='true'
              width={index === 1 ? 215 : 110}
              height={110}
              className={`h-27.5 object-cover ${index === 1 ? 'w-53.75' : 'w-27.5'}`}
            />
            <p className='m-0 t14-medium max-w-66 text-(--content-neutral-strong)'>
              {card.description}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
