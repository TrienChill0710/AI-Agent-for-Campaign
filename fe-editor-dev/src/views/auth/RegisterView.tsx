'use client';

import { Eye, EyeOff } from 'lucide-react';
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

interface RegisterFormData {
  email: string;
  password: string;
  confirmPassword: string;
}

const STATE_TRANSITION = { duration: 0.2, ease: [0.16, 1, 0.3, 1] } as const;

export default function RegisterView() {
  const [registered, setRegistered] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const { handleSubmit, control, formState, getValues } = useForm<RegisterFormData>({
    mode: 'onChange',
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  // Chưa có backend register — chỉ chuyển sang màn hình xác nhận email.
  const onSubmit = (_data: RegisterFormData) => {
    setRegistered(true);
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
              {registered ? (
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
                      Check your email
                    </Text>
                    <Text size='14' weight='medium' color='muted'>
                      We’ve sent a verification link to your email. Click the link to finish setting
                      up your account.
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
                      Sign up
                    </Text>
                    <div className='flex items-center gap-2'>
                      <Text size='14' weight='medium' color='muted'>
                        Already have an account?
                      </Text>
                      <Link
                        href='/login'
                        className='t14-medium text-(--content-primary-default) transition-colors hover:text-(--background-primary-hover)'
                      >
                        Sign in
                      </Link>
                    </div>
                  </div>

                  {/* Form */}
                  <form
                    onSubmit={handleSubmit(onSubmit)}
                    noValidate
                    className='flex flex-col gap-12'
                  >
                    <div className='flex flex-col gap-7'>
                      {/* Email */}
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

                      {/* Password */}
                      <div className='flex flex-col gap-2'>
                        <label className='t12-medium text-(--content-neutral-medium)'>
                          Password
                        </label>
                        <FormTextInput
                          control={control}
                          name='password'
                          autoComplete='new-password'
                          rules={{
                            required: {
                              value: true,
                              message: 'Password is required',
                            },
                            minLength: {
                              value: 6,
                              message: 'Min length is 6 characters',
                            },
                          }}
                          type={showPassword ? 'text' : 'password'}
                          placeholder='Enter your password'
                          rightIcon={
                            <button
                              type='button'
                              onClick={() => setShowPassword((value) => !value)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className='flex items-center justify-center text-(--content-neutral-medium) transition-colors hover:text-(--content-neutral-strong)'
                            >
                              <AnimatePresence mode='wait' initial={false}>
                                <motion.span
                                  key={showPassword ? 'show' : 'hide'}
                                  initial={{ opacity: 0, scale: 0.6 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.6 }}
                                  transition={{ duration: 0.12 }}
                                  className='flex items-center justify-center'
                                >
                                  {showPassword ? (
                                    <EyeOff className='h-4 w-4' />
                                  ) : (
                                    <Eye className='h-4 w-4' />
                                  )}
                                </motion.span>
                              </AnimatePresence>
                            </button>
                          }
                        />
                      </div>

                      {/* Confirm password */}
                      <div className='flex flex-col gap-2'>
                        <label className='t12-medium text-(--content-neutral-medium)'>
                          Confirm password
                        </label>
                        <FormTextInput
                          control={control}
                          name='confirmPassword'
                          autoComplete='new-password'
                          rules={{
                            required: {
                              value: true,
                              message: 'Please confirm your password',
                            },
                            validate: (value) =>
                              value === getValues('password') ||
                              "The passwords don't match. Please try again.",
                          }}
                          type={showConfirmPassword ? 'text' : 'password'}
                          placeholder='Re-enter your password'
                          rightIcon={
                            <button
                              type='button'
                              onClick={() => setShowConfirmPassword((value) => !value)}
                              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                              className='flex items-center justify-center text-(--content-neutral-medium) transition-colors hover:text-(--content-neutral-strong)'
                            >
                              <AnimatePresence mode='wait' initial={false}>
                                <motion.span
                                  key={showConfirmPassword ? 'show' : 'hide'}
                                  initial={{ opacity: 0, scale: 0.6 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.6 }}
                                  transition={{ duration: 0.12 }}
                                  className='flex items-center justify-center'
                                >
                                  {showConfirmPassword ? (
                                    <EyeOff className='h-4 w-4' />
                                  ) : (
                                    <Eye className='h-4 w-4' />
                                  )}
                                </motion.span>
                              </AnimatePresence>
                            </button>
                          }
                        />
                      </div>
                    </div>

                    <div className='flex flex-col gap-4'>
                      <Button
                        type='submit'
                        variant='primary'
                        size='lg'
                        className='w-full'
                        style={{ borderRadius: 16 }}
                        disabled={!formState.isValid}
                      >
                        Sign up
                      </Button>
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
