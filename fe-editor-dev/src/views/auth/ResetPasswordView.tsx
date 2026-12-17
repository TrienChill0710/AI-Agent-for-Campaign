'use client';

import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import loginBg from '@/assets/images/login-bg.jpg';
import UnionLogo from '@/assets/images/union-logo.svg';
import Button from '@/components/common/Button';
import FormTextInput from '@/components/form/FormTextInput';
import Text from '@/components/system/Text';
import { AuthMotion, entranceContainer, entranceItem } from '@/views/auth/authMotion';

interface ResetPasswordFormData {
  email: string;
}

const STATE_TRANSITION = { duration: 0.2, ease: [0.16, 1, 0.3, 1] } as const;

export default function ResetPasswordView() {
  const [sent, setSent] = useState(false);

  const { handleSubmit, control, formState } = useForm<ResetPasswordFormData>({
    mode: 'onChange',
    defaultValues: {
      email: '',
    },
  });

  // Chưa có backend endpoint — chỉ chuyển sang màn hình xác nhận đã gửi link.
  const onSubmit = () => {
    setSent(true);
  };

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
            className='flex w-full max-w-125 flex-col items-center gap-12 rounded-3xl bg-(--background-common-surface) p-12'
          >
            <AnimatePresence mode='wait' initial={false}>
              {sent ? (
                <motion.div
                  key='sent'
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={STATE_TRANSITION}
                  className='flex w-full flex-col items-center gap-12'
                >
                  <div className='flex w-full flex-col gap-2'>
                    <Text as='h1' size='36' weight='regular' className='t36-display'>
                      Check your inbox
                    </Text>
                    <Text size='14' weight='medium' color='muted'>
                      We’ve sent a password reset link to your email. Click the link to finish
                      resetting your password.
                    </Text>
                  </div>

                  <Link
                    href='/login'
                    className='t14-medium text-(--content-primary-default) transition-colors hover:text-(--background-primary-hover)'
                  >
                    Back to sign in
                  </Link>
                </motion.div>
              ) : (
                <motion.div
                  key='form'
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={STATE_TRANSITION}
                  className='flex w-full flex-col gap-12'
                >
                  {/* Header */}
                  <div className='flex flex-col gap-2'>
                    <Text as='h1' size='36' weight='regular' className='t36-display'>
                      Reset password
                    </Text>
                    <Text size='14' weight='medium' color='muted'>
                      Enter your verified email address and we’ll send you a password reset link.
                    </Text>
                  </div>

                  {/* Form */}
                  <form
                    onSubmit={handleSubmit(onSubmit)}
                    noValidate
                    className='flex flex-col gap-12'
                  >
                    <div className='flex flex-col gap-7'>
                      <div className='flex flex-col gap-2'>
                        <label className='t12-medium text-(--content-neutral-medium)'>Email</label>
                        <FormTextInput
                          control={control}
                          name='email'
                          autoComplete='email'
                          rules={{
                            required: {
                              value: true,
                              message: 'Email is required',
                            },
                          }}
                          placeholder='Your email'
                        />
                      </div>
                    </div>

                    <div className='flex flex-col items-center gap-6'>
                      <Button
                        type='submit'
                        variant='primary'
                        size='lg'
                        className='w-full'
                        style={{ borderRadius: 16 }}
                        disabled={!formState.isValid}
                      >
                        Continue
                      </Button>
                      <Link
                        href='/login'
                        className='t14-medium text-(--content-primary-default) transition-colors hover:text-(--background-primary-hover)'
                      >
                        Back to sign in
                      </Link>
                    </div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </div>
    </AuthMotion>
  );
}
