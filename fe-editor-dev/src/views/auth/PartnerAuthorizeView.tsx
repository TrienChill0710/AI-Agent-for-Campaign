'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { LayoutGrid, OctagonAlert, RefreshCw, TvMinimalPlay } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import authorizeBg from '@/assets/images/fiora-integration/authorize-bg.webp';
import DiagramFlowIcon from '@/assets/images/fiora-integration/diagram-flow-horizontal.svg';
import FioraLogo from '@/assets/images/fiora-integration/fiora-logo.svg';
import MakeitLogo from '@/assets/images/fiora-integration/makeit-logo.svg';
import Button from '@/components/system/Button/Button';
import {
  CANCEL_CLOSE_FALLBACK_MS,
  describeScope,
  FIORA_AUTHORIZE_INTRO,
  FIORA_AUTHORIZE_TITLE,
  FIORA_PERMISSIONS,
  type FioraPermissionKey,
  fioraLinkedElsewhereMessage,
} from '@/constants/partnerAuthorize.constant';
import { CookieNames } from '@/enums/global.enum';
import useCookies from '@/hooks/useCookies.hook';
import {
  type AuthorizeInfo,
  type AuthorizeRequest,
  type AuthorizeResult,
  type ConsentDecision,
  fetchAuthorizeInfo,
  isLinkedElsewhereError,
  linkedElsewhereEmailOf,
  submitConsent,
} from '@/lib/services/partnerAuthorize.service';
import { apiErrorMessage } from '@/utils/apiError.util';
import { buildLoginUrl } from '@/utils/redirectBack.util';
import { staticImageSrc } from '@/utils/static-image-src.util';

const PERMISSION_ICONS: Record<FioraPermissionKey, ReactNode> = {
  sync: <RefreshCw size={24} aria-hidden='true' />,
  flows: <DiagramFlowIcon aria-hidden='true' className='size-6' />,
  storefront: <TvMinimalPlay size={24} aria-hidden='true' />,
};

const avatarInitials = (email: string) =>
  email
    .split('@')[0]
    .split(/[._-]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || '?';

function Spinner({ label }: { label: string }) {
  return (
    <div role='status' className='flex min-h-screen items-center justify-center p-6'>
      <div
        className='h-9 w-9 animate-spin rounded-full border-4 border-(--background-neutral-medium) border-t-(--background-primary-default)'
        aria-hidden='true'
      />
      <span className='sr-only'>{label}</span>
    </div>
  );
}

function RequestError({ message }: { message: string }) {
  return (
    <div className='flex min-h-screen items-center justify-center p-6'>
      <div className='flex max-w-md flex-col items-center gap-4 text-center'>
        <h1 className='m-0 t24-semibold text-(--content-neutral-strong)'>
          This authorization request is not valid
        </h1>
        <p className='m-0 t14-regular text-(--content-neutral-medium)'>{message}</p>
      </div>
    </div>
  );
}

function ErrorNotice({ message }: { message: string }) {
  return (
    <p
      role='alert'
      className='m-0 t12-medium flex items-start gap-2 rounded-xl bg-(--background-danger-subtle) px-4 py-3 text-(--content-danger-default)'
    >
      <OctagonAlert size={16} aria-hidden='true' className='mt-px shrink-0' />
      {message}
    </p>
  );
}

interface ActionsProps {
  busy: boolean;
  approveDisabled: boolean;
  approveLabel: string;
  onCancel: () => void;
  onApprove: () => void;
}

function Actions({ busy, approveDisabled, approveLabel, onCancel, onApprove }: ActionsProps) {
  return (
    <div className='flex gap-4'>
      <Button
        variant='outline'
        color='neutral'
        size='medium'
        wrapperClassName='flex flex-1'
        className='w-full'
        isDisabled={busy}
        onPress={onCancel}
      >
        Cancel
      </Button>
      <Button
        color='neutral'
        size='medium'
        wrapperClassName='flex flex-1'
        className='w-full'
        isDisabled={busy || approveDisabled}
        onPress={onApprove}
      >
        {approveLabel}
      </Button>
    </div>
  );
}

interface ScreenProps {
  info: AuthorizeInfo;
  errorMessage: string | null;
  actions: ReactNode;
}

/** Fiora P05 UC02 step 4: the Authorize screen with the spec's copy and permissions. */
function FioraAuthorizeScreen({ info, errorMessage, actions }: ScreenProps) {
  const email = info.shop.email;

  return (
    <div
      className='flex min-h-screen items-center justify-center bg-cover bg-center px-6 py-6 lg:px-28'
      style={{ backgroundImage: `url(${staticImageSrc(authorizeBg)})` }}
    >
      <div className='flex w-full max-w-7xl flex-col items-center justify-between gap-12 lg:flex-row'>
        <div className='flex items-center gap-4 text-(--content-on-subtle-action-primary)'>
          {/* Figma 486:12077: the white logos sit on the authorize background, each centred in a
              225 / 145 box. */}
          <span className='flex w-56.25 justify-center'>
            <MakeitLogo aria-label='MakeIt' role='img' className='h-10 w-54' />
          </span>
          <span aria-hidden='true' className='t20-semibold'>
            ×
          </span>
          <span className='flex w-36.25 justify-center'>
            <FioraLogo aria-label='Fiora' role='img' className='h-10 w-35.75' />
          </span>
        </div>

        <div className='flex w-full max-w-125 flex-col gap-9 rounded-3xl bg-(--background-common-surface) p-12 shadow-lg'>
          <div className='flex flex-col gap-8'>
            {email && (
              <div className='flex items-center gap-2'>
                <span className='t12-bold flex size-9 items-center justify-center rounded-full bg-(--background-info-default) text-(--content-others-inverse)'>
                  {avatarInitials(email)}
                </span>
                <span className='t14-medium text-(--content-neutral-strong)'>{email}</span>
              </div>
            )}
            <h1 className='m-0 t30-semibold text-(--content-neutral-strong)'>
              {FIORA_AUTHORIZE_TITLE}
            </h1>
          </div>

          <div className='flex flex-col gap-6'>
            <p className='m-0 t14-regular text-(--content-neutral-medium)'>
              {FIORA_AUTHORIZE_INTRO}
            </p>
            <ul className='m-0 flex list-none flex-col gap-6 p-0'>
              {FIORA_PERMISSIONS.map((permission) => (
                <li key={permission.key} className='flex items-center gap-4'>
                  <span className='flex rounded-xl bg-(--background-neutral-light) p-3 text-(--content-neutral-strong)'>
                    {PERMISSION_ICONS[permission.key]}
                  </span>
                  <span className='flex flex-1 flex-col gap-1'>
                    <span className='t14-semibold text-(--content-neutral-strong)'>
                      {permission.title}
                    </span>
                    <span className='t12-regular text-(--content-neutral-medium)'>
                      {permission.description}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {errorMessage && <ErrorNotice message={errorMessage} />}
          {actions}
        </div>
      </div>
    </div>
  );
}

/** Any other partner app: its name, logo, description and requested scopes. */
function GenericAuthorizeScreen({ info, errorMessage, actions }: ScreenProps) {
  const appName = info.appName || 'This app';

  return (
    <div className='flex min-h-screen items-center justify-center p-6'>
      <div className='flex w-full max-w-125 flex-col gap-8 rounded-3xl bg-(--background-common-surface) p-12 shadow-lg'>
        <div className='flex items-center gap-4'>
          {info.logoUrl ? (
            // biome-ignore lint/performance/noImgElement: partner logos are arbitrary remote URLs next/image is not configured for
            <img
              src={info.logoUrl}
              alt=''
              width={48}
              height={48}
              className='size-12 shrink-0 rounded-lg object-contain'
            />
          ) : (
            <div className='flex size-12 shrink-0 items-center justify-center rounded-lg bg-(--background-neutral-light) text-(--content-neutral-medium)'>
              <LayoutGrid size={24} aria-hidden />
            </div>
          )}
          <h1 className='m-0 t24-semibold text-(--content-neutral-strong)'>
            {`Authorize “${appName}” to access your MakeIt store?`}
          </h1>
        </div>

        {info.shop.shopDomain && (
          <p className='m-0 t14-medium text-(--content-neutral-strong)'>{info.shop.shopDomain}</p>
        )}
        {info.description && (
          <p className='m-0 t14-regular text-(--content-neutral-medium)'>{info.description}</p>
        )}

        {info.scopes.length > 0 && (
          <div className='flex flex-col gap-3'>
            <p className='m-0 t14-regular text-(--content-neutral-medium)'>
              {`${appName} is requesting the following permissions:`}
            </p>
            <ul
              aria-label='Permissions'
              className='m-0 flex list-disc flex-col gap-1 pl-5 t14-regular text-(--content-neutral-strong)'
            >
              {info.scopes.map((scope) => (
                <li key={scope}>{describeScope(scope)}</li>
              ))}
            </ul>
          </div>
        )}

        {errorMessage && <ErrorNotice message={errorMessage} />}
        {actions}
      </div>
    </div>
  );
}

/**
 * `/oauth/authorize?client_id&redirect_uri&state`: a partner app (Fiora's
 * UC02 Connect, or any other) asks this shop for access. Sends a logged-out
 * user to login and back here, then Approve / Cancel go through
 * `POST /oauth/authorize/consent` and on to the partner's redirect.
 */
export default function PartnerAuthorizeView() {
  const searchParams = useSearchParams();
  const { getCookie, removeCookie } = useCookies();
  const clientId = searchParams.get('client_id') ?? '';
  const redirectUri = searchParams.get('redirect_uri') ?? '';
  const state = searchParams.get('state') ?? '';
  const isComplete = Boolean(clientId && redirectUri && state);
  const request: AuthorizeRequest = { clientId, redirectUri, state };

  const [isCancelling, setIsCancelling] = useState(false);
  const cancelTimer = useRef<number | null>(null);

  const authorize = useQuery<AuthorizeResult>({
    queryKey: ['partner-authorize', clientId, redirectUri, state],
    // No session cookie: skip the call, it can only answer login_required.
    queryFn: () =>
      getCookie(CookieNames.SESSION)
        ? fetchAuthorizeInfo({ clientId, redirectUri, state })
        : Promise.resolve<AuthorizeResult>({ status: 'login_required' }),
    enabled: isComplete,
    retry: false,
  });

  const consent = useMutation({
    mutationFn: (decision: ConsentDecision) => submitConsent(request, decision),
    onSuccess: (redirectUrl) => window.location.assign(redirectUrl),
    onError: (error, decision) => {
      if (decision === 'deny') setIsCancelling(false);
      if (
        decision === 'approve' &&
        isLinkedElsewhereError(error) &&
        !linkedElsewhereEmailOf(error)
      ) {
        // The masked email comes with GET /oauth/authorize once the link exists.
        void authorize.refetch();
      }
    },
  });

  const needsLogin = authorize.data?.status === 'login_required';

  useEffect(() => {
    if (!needsLogin) return;
    // A stale session would bounce straight back from /login: drop it first.
    removeCookie(CookieNames.SESSION, { path: '/' });
    removeCookie(CookieNames.REFRESH_TOKEN, { path: '/' });
    window.location.replace(buildLoginUrl(`${window.location.pathname}${window.location.search}`));
  }, [needsLogin, removeCookie]);

  useEffect(
    () => () => {
      if (cancelTimer.current !== null) window.clearTimeout(cancelTimer.current);
    },
    [],
  );

  if (!isComplete) {
    return <RequestError message='The link is missing client_id, redirect_uri or state.' />;
  }
  if (authorize.isError) {
    return (
      <RequestError
        message={apiErrorMessage(authorize.error, 'Please go back to the app and try again.')}
      />
    );
  }
  if (!authorize.data || authorize.data.status !== 'ready') {
    return <Spinner label='Loading authorization request' />;
  }

  const { info } = authorize.data;
  const approveFailed = consent.isError && consent.variables === 'approve';
  const linkedByError = approveFailed && info.isFiora && isLinkedElsewhereError(consent.error);
  const isLinkedElsewhere = info.linkedElsewhere !== null || linkedByError;
  const maskedEmail =
    info.linkedElsewhere?.maskedEmail ??
    (linkedByError ? linkedElsewhereEmailOf(consent.error) : null);

  // Fiora (spec P05): the only message on this screen is UC02.3 (linked elsewhere).
  let errorMessage: string | null = null;
  if (isLinkedElsewhere && info.isFiora) {
    errorMessage = fioraLinkedElsewhereMessage(maskedEmail);
  } else if (info.isFiora) {
    errorMessage = null;
  } else if (approveFailed) {
    errorMessage = apiErrorMessage(consent.error, 'Could not connect. Please try again.');
  } else if (consent.isError) {
    errorMessage = 'Could not cancel. Please close this tab.';
  }

  const busy = consent.isPending || consent.isSuccess || isCancelling;
  const approving = consent.variables === 'approve' && (consent.isPending || consent.isSuccess);

  const handleCancel = () => {
    // UC02.2: nothing is linked. Close the tab; if the browser keeps it open
    // (a tab the script did not open), deny so the partner's callback sees
    // access_denied and takes the user back.
    setIsCancelling(true);
    window.close();
    cancelTimer.current = window.setTimeout(() => {
      cancelTimer.current = null;
      consent.mutate('deny');
    }, CANCEL_CLOSE_FALLBACK_MS);
  };

  const actions = (
    <Actions
      busy={busy}
      approveDisabled={isLinkedElsewhere && info.isFiora}
      approveLabel={info.isFiora ? 'Approve & Connect' : approving ? 'Connecting...' : 'Approve'}
      onCancel={handleCancel}
      onApprove={() => consent.mutate('approve')}
    />
  );

  return info.isFiora ? (
    <FioraAuthorizeScreen info={info} errorMessage={errorMessage} actions={actions} />
  ) : (
    <GenericAuthorizeScreen info={info} errorMessage={errorMessage} actions={actions} />
  );
}
