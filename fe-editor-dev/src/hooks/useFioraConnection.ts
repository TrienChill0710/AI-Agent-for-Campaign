'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FIORA_CONNECTION_QUERY_KEY, FIORA_REAUTH_REQUIRED } from '@/constants/fiora.constant';
import { fetchFioraConnection, launchFiora, startFioraConnect } from '@/lib/services/fiora.service';
import { apiErrorCode } from '@/utils/apiError.util';

/** How often to check whether the connect tab was closed (UC01.2: closed midway). */
const CONNECT_TAB_POLL_INTERVAL = 500;

export type FioraConnectionStatus = 'checking' | 'connecting' | 'disconnected' | 'connected';

/**
 * The shop's link to its Fiora account (sidebar Fiora item, Setting → Integration):
 * - not connected ⇒ `connect` opens the connect flow (Fiora sign in → Authorize) in a new tab;
 *   this tab stays as it is (spec P05 IN-02). The result page (`/integrations/fiora/callback`)
 *   announces the change on the link channel, so Setting switches to Connected with no reload;
 * - connected ⇒ `launch` opens Fiora in a new tab, already signed in.
 */
export function useFioraConnection() {
  const queryClient = useQueryClient();
  const connectTabRef = useRef<Window | null>(null);
  const [isConnectTabOpen, setIsConnectTabOpen] = useState(false);
  const [isLaunching, setIsLaunching] = useState(false);

  const connectionQuery = useQuery({
    queryKey: FIORA_CONNECTION_QUERY_KEY,
    queryFn: fetchFioraConnection,
    // Disconnected from Fiora (another app, no shared channel): re-read when the user comes back
    // to this tab, so Setting shows Not connected without a reload (spec P05 IN-04).
    refetchOnWindowFocus: 'always',
  });
  const connection = connectionQuery.data;
  const isConnected = connection?.connected === true;

  const refreshConnection = useCallback(
    () => queryClient.invalidateQueries({ queryKey: FIORA_CONNECTION_QUERY_KEY }),
    [queryClient],
  );

  const connect = useCallback(async () => {
    if (connectTabRef.current && !connectTabRef.current.closed) {
      connectTabRef.current.focus();
      return;
    }

    // Open the tab synchronously inside the click, then point it at Fiora once the URL arrives:
    // a tab opened after the await would be blocked.
    const tab = window.open('', '_blank');
    if (!tab) return;
    tab.opener = null;

    connectTabRef.current = tab;
    setIsConnectTabOpen(true);

    try {
      tab.location.href = await startFioraConnect();
    } catch {
      tab.close();
      connectTabRef.current = null;
      setIsConnectTabOpen(false);
    }
  }, []);

  // The connect tab closed (approved, cancelled or shut midway) → re-read the link. Approving
  // also announces it on the link channel (useFioraLinkSync), so this is only the safety net.
  useEffect(() => {
    if (!isConnectTabOpen) return;

    const timer = window.setInterval(() => {
      if (!connectTabRef.current || connectTabRef.current.closed) {
        connectTabRef.current = null;
        setIsConnectTabOpen(false);
        void refreshConnection();
      }
    }, CONNECT_TAB_POLL_INTERVAL);

    return () => window.clearInterval(timer);
  }, [isConnectTabOpen, refreshConnection]);

  const launch = useCallback(async () => {
    if (isLaunching) return;

    // Same as Connect: the tab has to be opened inside the click.
    const tab = window.open('', '_blank');
    if (!tab) return;
    tab.opener = null;

    setIsLaunching(true);
    try {
      tab.location.href = await launchFiora();
    } catch (error) {
      tab.close();
      // The grant is gone: Setting goes back to Not connected (P05 IN-04).
      if (apiErrorCode(error) === FIORA_REAUTH_REQUIRED) void refreshConnection();
    } finally {
      setIsLaunching(false);
    }
  }, [isLaunching, refreshConnection]);

  let status: FioraConnectionStatus = 'disconnected';
  if (isConnected) status = 'connected';
  else if (isConnectTabOpen) status = 'connecting';
  else if (connectionQuery.isPending) status = 'checking';

  return {
    /** The full link payload (P05 Setting → Integration reads its optional figures). */
    connection,
    status,
    fioraEmail: connection?.fioraEmail ?? null,
    isLaunching,
    connect,
    launch,
  };
}
