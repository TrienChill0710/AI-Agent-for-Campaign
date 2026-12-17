'use client';

import { useMutation } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import ShopifyIcon from '@/assets/icons/shopify.svg';
import loginBg from '@/assets/images/login-bg.jpg';
import UnionLogo from '@/assets/images/union-logo.svg';
import Button from '@/components/common/Button';
import FormTextInput from '@/components/form/FormTextInput';
import Text from '@/components/system/Text';
import routers, { routesConstant } from '@/constants/router.constant';
import { CookieNames } from '@/enums/global.enum';
import useCookies from '@/hooks/useCookies.hook';
import { authControllerLoginMutation } from '@/lib/api/@tanstack/react-query.gen';
import { readCallbackUrl, rememberReturnPath } from '@/utils/redirectBack.util';
import { AuthMotion, entranceContainer, entranceItem } from '@/views/auth/authMotion';

interface LoginFormData {
  shopDomain: string;
  password: string;
}

export default function LoginView() {
  const router = useRouter();
  const { getCookie, setCookie } = useCookies();
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  // Sent here by the partner Authorize screen (spec P05 UC02 step 2, Figma 486:11999): the MakeIt
  // Sign in of the Fiora connect flow — only Continue with Shopify.
  const [partnerReturn, setPartnerReturn] = useState<string | null>(null);

  // Auto redirect if already authenticated: back to the Authorize screen when it sent us here, else home
  useEffect(() => {
    const session = getCookie(CookieNames.SESSION);
    if (session) {
      router.replace(readCallbackUrl(window.location.search) ?? '/');
    } else {
      setPartnerReturn(readCallbackUrl(window.location.search));
      setIsCheckingAuth(false);
    }
  }, [getCookie, router]);

  // Login mutation
  const loginMutation = useMutation({
    ...authControllerLoginMutation(),
    onSuccess: (response) => {
      const { accessToken, refreshToken } = response.data;
      setCookie(CookieNames.SESSION, accessToken, { path: '/' });
      setCookie(CookieNames.REFRESH_TOKEN, refreshToken, { path: '/' });
      router.push(readCallbackUrl(window.location.search) ?? routers.home.router);
    },
    onError: (error) => {
      console.error('Login error:', error);
      setLoginError('Invalid shop domain or password');
    },
  });

  const { handleSubmit, control, formState } = useForm<LoginFormData>({
    mode: 'onChange',
    defaultValues: {
      shopDomain: '',
      password: '',
    },
  });

  const onSubmit = (data: LoginFormData) => {
    setLoginError(null);
    loginMutation.mutate({
      body: {
        shopDomain: data.shopDomain,
        password: data.password,
      },
    });
  };

  const handleShopifyLogin = () => {
    // Shopify sends the browser back to `/callback`, not here: keep the way back to Authorize.
    if (partnerReturn) rememberReturnPath(partnerReturn);
    window.location.href = routesConstant.dashBoardShopify;
  };

  if (isCheckingAuth) {
    return null;
  }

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
                Sign in
              </Text>
              {partnerReturn && (
                <Text size='14' weight='medium' color='muted'>
                  Sign in to your MakeIt POD Workstation
                </Text>
              )}
              {/* TODO: Add back the register link when we have a registration page */}
              {/* <div className='flex items-center gap-2'>
                <Text size='14' weight='medium' color='muted'>
                  New user?
                </Text>
                <Link
                  href='/register'
                  className='t14-medium text-(--content-primary-default) transition-colors hover:text-(--background-primary-hover)'
                >
                  Create an account
                </Link> 
              </div>*/}
            </div>

            {partnerReturn ? (
              <button
                type='button'
                onClick={handleShopifyLogin}
                className='flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-(--background-neutral-strong) px-6 text-white transition-colors hover:bg-(--background-neutral-strong-hover)'
              >
                <ShopifyIcon className='h-6 w-6' aria-hidden='true' />
                <span className='t16-bold'>Continue with Shopify</span>
              </button>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className='flex flex-col gap-12'>
                <div className='flex flex-col gap-7'>
                  {loginError && (
                    <div className='rounded-lg border border-(--content-danger-default) bg-(--background-danger-subtle) p-3'>
                      <Text as='p' size='14' color='danger'>
                        {loginError}
                      </Text>
                    </div>
                  )}

                  {/* Shop domain */}
                  <div className='flex flex-col gap-2'>
                    <label className='t12-medium text-(--content-neutral-medium)'>
                      Shop domain
                    </label>
                    <FormTextInput
                      control={control}
                      name='shopDomain'
                      autoComplete='username'
                      rules={{
                        required: {
                          value: true,
                          message: 'Shop domain is required',
                        },
                        pattern: {
                          value: /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/,
                          message: 'Shop domain is not valid',
                        },
                      }}
                      placeholder='mystore.myshopify.com'
                    />
                  </div>

                  {/* Password */}
                  <div className='flex flex-col gap-2'>
                    <div className='flex items-center justify-between'>
                      <label className='t12-medium text-(--content-neutral-medium)'>Password</label>
                      <Link
                        href='/forgot-password'
                        className='t12-medium text-(--content-primary-default) transition-colors hover:text-(--background-primary-hover)'
                      >
                        Forget password?
                      </Link>
                    </div>
                    <FormTextInput
                      control={control}
                      name='password'
                      autoComplete='current-password'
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
                </div>

                <div className='flex flex-col gap-4'>
                  <Button
                    type='submit'
                    variant='primary'
                    size='lg'
                    className='w-full'
                    style={{ borderRadius: 16 }}
                    loading={loginMutation.isPending}
                    disabled={!formState.isValid || loginMutation.isPending}
                  >
                    Continue
                  </Button>

                  <div className='flex items-center gap-1'>
                    <div className='h-px flex-1 bg-(--border-neutral-light)' />
                    <span className='t12-medium text-(--content-neutral-light)'>or</span>
                    <div className='h-px flex-1 bg-(--border-neutral-light)' />
                  </div>

                  {/* Shopify SSO */}
                  <button
                    type='button'
                    onClick={handleShopifyLogin}
                    className='flex h-12 w-full items-center justify-center gap-3 rounded-2xl bg-(--background-neutral-strong) text-white transition-colors hover:bg-(--background-neutral-strong-hover)'
                  >
                    <ShopifyIcon className='h-6 w-6' />
                    <span className='t16-bold'>Sign in with Shopify</span>
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      </div>
    </AuthMotion>
  );
}
