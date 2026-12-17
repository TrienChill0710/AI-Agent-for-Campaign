'use client';

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import { useEffect, useMemo } from 'react';
import { I18nProvider } from 'react-aria-components';
import GlobalImageFallback from '@/components/common/GlobalImageFallback';
import Loading from '@/components/common/Loading';
import DeleteModal from '@/components/modal/DeleteModal';
import GeneralModal from '@/components/modal/GeneralModal';
import { ERRORS_MESSAGE, SUCCESS_MESSAGES } from '@/constants/error.constant';
import { MUTATION_MESSAGE, QUERY_MESSAGE } from '@/constants/toast.constant';
import { useDragToScroll } from '@/hooks/useDragToScroll.hook';
import type { Session } from '@/interfaces/global.interface';
import SessionProvider from '@/providers/SessionProvider';
import { useSessionStore } from '@/stores/sessionStore';
import { toastQueryMetaError } from '@/utils/query-meta-error-toast.util';
import { toastError, toastSuccess } from '@/utils/toast.util';

export interface RootProviderProps {
  session?: Session | null;
}

export default function RootProvider({
  session,
  children,
}: React.PropsWithChildren<RootProviderProps>) {
  useDragToScroll();

  const queryClient = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            refetchOnWindowFocus: false,
          },
        },
        queryCache: new QueryCache({
          onError(error, query) {
            if (toastQueryMetaError(query)) return;
            const key = (query.queryKey?.[0] as any)?._id as string;
            if (!key) return;
            if (QUERY_MESSAGE.NO_SHOW_MESSAGE_ERROR[key]) return;
            if (QUERY_MESSAGE.NOT_SHOW_MESSAGE_SUCCESS[key]) return;
            toastError(error?.message || ERRORS_MESSAGE.DEFAULT);
          },
          onSuccess(data, query) {
            const key = (query.queryKey?.[0] as any)?._id as string;
            if (!key) return;
            if (QUERY_MESSAGE.SHOW_MESSAGE_SUCCESS[key]) {
              toastSuccess((data as any)?.message);
            }
          },
        }),
        mutationCache: new MutationCache({
          onError(error, _variables, _context, mutate) {
            if (error?.name === 'AbortError') return;
            const mutateKeys = mutate?.options?.mutationKey as string[];
            if (mutateKeys?.some((key) => MUTATION_MESSAGE.NO_SHOW_MESSAGE_ERROR[key])) return;
            toastError(error?.message || ERRORS_MESSAGE.DEFAULT);
          },
          onSuccess(data, _variables, _context, mutate) {
            const mutateKeys = mutate?.options?.mutationKey as string[];
            if (mutateKeys?.some((key) => MUTATION_MESSAGE.NO_SHOW_MESSAGE_SUCCESS[key])) return;
            toastSuccess((data as any)?.message || SUCCESS_MESSAGES.DEFAULT);
          },
        }),
      }),
    [],
  );

  useEffect(() => {
    useSessionStore.setState({ session: session ?? null });
  }, [session]);

  dayjs.extend(utc);
  dayjs.extend(timezone);
  dayjs.tz.setDefault('Asia/Tokyo');

  return (
    // Khong set locale thi react-aria lay locale cua trinh duyet, nen Calendar /
    // DateField hien tieng Viet trong khi ca app dung tieng Anh.
    <I18nProvider locale='en-US'>
      <QueryClientProvider client={queryClient}>
        <GlobalImageFallback />
        <GeneralModal />
        <DeleteModal />
        <Loading />
        <SessionProvider>{children}</SessionProvider>
      </QueryClientProvider>
    </I18nProvider>
  );
}
