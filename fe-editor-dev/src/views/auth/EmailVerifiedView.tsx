'use client';

import { motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import loginBg from '@/assets/images/login-bg.jpg';
import UnionLogo from '@/assets/images/union-logo.svg';
import Button from '@/components/common/Button';
import Text from '@/components/system/Text';
import { AuthMotion, entranceContainer, entranceItem } from '@/views/auth/authMotion';

export default function EmailVerifiedView() {
  const router = useRouter();

  return (
    <AuthMotion>
      <div className='relative min-h-screen overflow-hidden bg-(--background-common-surface)'>
        <img
          src={loginBg.src}
          alt=''
          aria-hidden='true'
          className='absolute inset-0 h-full w-full object-cover'
        />
        <motion.div
          variants={entranceContainer}
          initial='hidden'
          animate='show'
          className='relative z-10 flex min-h-screen flex-col items-center justify-center gap-10 px-6 py-6 lg:flex-row lg:gap-40 lg:px-28 xl:gap-64'
        >
          <motion.div variants={entranceItem} className='shrink-0'>
            <UnionLogo className='w-60 drop-shadow-sm' />
          </motion.div>

          <motion.div
            variants={entranceItem}
            className='flex w-full max-w-125 flex-col gap-12 rounded-3xl bg-(--background-common-surface) p-12'
          >
            {/* Header */}
            <div className='flex flex-col gap-2'>
              <Text as='h1' size='36' weight='regular' className='t36-display'>
                All set!
              </Text>
              <Text size='14' weight='medium' color='muted'>
                Your account is ready. Let’s make it happen.
              </Text>
            </div>

            {/* Buttons */}
            <div className='flex flex-col gap-6'>
              <Button
                type='button'
                variant='primary'
                size='lg'
                className='w-full'
                style={{ borderRadius: 16 }}
                onClick={() => router.push('/')}
              >
                Go to MakeIt
              </Button>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </AuthMotion>
  );
}
