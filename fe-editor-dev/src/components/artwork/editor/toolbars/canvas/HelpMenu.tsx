'use client';

import {
  Book,
  Bug,
  CircleCheck,
  CircleHelp,
  FileWarning,
  Keyboard,
  Lightbulb,
  Mail,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button as RACButton, MenuItem as RACMenuItem } from 'react-aria-components';
import Menu, { MenuTrigger } from '@/components/system/Menu/Menu';
import HelpForm from '@/components/artwork/editor/toolbars/canvas/HelpForm';
import KeyboardShortcuts from '@/components/artwork/editor/toolbars/canvas/KeyboardShortcuts';

type HelpView = 'menu' | 'report' | 'suggest' | 'contact' | 'shortcuts' | null;
type ToastState = { type: 'success' | 'error'; message: string } | null;

const FORM_CONFIGS: Record<
  Exclude<HelpView, 'menu' | 'shortcuts' | null>,
  { title: string; placeholder: string; ariaLabel: string; successMessage: string }
> = {
  report: {
    title: 'Report a bug',
    placeholder: 'What happened and what did you expect?',
    ariaLabel: 'Report a bug',
    successMessage: 'Report sent',
  },
  suggest: {
    title: 'Suggest a feature',
    placeholder: "Tell us what you'd love to see",
    ariaLabel: 'Suggest a feature',
    successMessage: 'Suggestion sent',
  },
  contact: {
    title: 'Contact support',
    placeholder: 'How can we help?',
    ariaLabel: 'Contact support',
    successMessage: 'Message sent',
  },
};

const ERROR_MESSAGE = 'Something went wrong. Please try again.';

const triggerClass =
  'flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-light)';

const popoverShadowClass = 'shadow-[var(--effect-elevation-bottom-100)]!'; // design-allow-arbitrary: elevation token

const menuClass = 'gap-1! min-w-[218px]!'; // design-allow-arbitrary: fixed menu width

const itemClass =
  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-(--content-neutral-medium) data-hovered:bg-(--background-neutral-light) data-hovered:text-(--content-neutral-strong) cursor-pointer outline-none transition-colors';

const iconClass = 'shrink-0 text-(--content-neutral-medium)';

export default function HelpMenu() {
  const [view, setView] = useState<HelpView>(null);
  const [toastState, setToastState] = useState<ToastState>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const pendingView = useRef<HelpView | null>(null);

  const handleMenuOpenChange = (open: boolean) => {
    if (open) {
      setView('menu');
    } else if (pendingView.current) {
      const next = pendingView.current;
      pendingView.current = null;
      setView(next);
    } else {
      setView(null);
    }
  };

  const isPanelView = view !== null && view !== 'menu';
  const formConfig = isPanelView && view !== 'shortcuts' ? FORM_CONFIGS[view] : null;

  useEffect(() => {
    if (!isPanelView) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setView(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPanelView]);

  useEffect(() => {
    if (!toastState) return;
    const timer = setTimeout(() => setToastState(null), 5000);
    return () => clearTimeout(timer);
  }, [toastState]);

  const handleSubmit = async (
    formView: Exclude<HelpView, 'menu' | 'shortcuts' | null>,
    text: string,
  ) => {
    const config = FORM_CONFIGS[formView];
    try {
      // TODO: replace with actual API call
      void text;
      setToastState({ type: 'success', message: config.successMessage });
    } catch (error) {
      setToastState({ type: 'error', message: ERROR_MESSAGE });
      throw error;
    }
  };

  return (
    <>
      <MenuTrigger isOpen={view === 'menu'} onOpenChange={handleMenuOpenChange}>
        <RACButton type='button' aria-label='Help' className={triggerClass} ref={buttonRef}>
          <CircleHelp size={16} />
        </RACButton>
        <Menu
          placement='top'
          offset={8}
          popoverClassName={popoverShadowClass}
          className={menuClass}
        >
          <RACMenuItem id='help-resources' className={itemClass} textValue='Help & Resources'>
            <Book size={16} className={iconClass} />
            Help &amp; Resources
          </RACMenuItem>
          <RACMenuItem
            id='report-bug'
            className={itemClass}
            textValue='Report a bug'
            onAction={() => {
              pendingView.current = 'report';
            }}
          >
            <Bug size={16} className={iconClass} />
            Report a bug
          </RACMenuItem>
          <RACMenuItem
            id='suggest-feature'
            className={itemClass}
            textValue='Suggest a feature'
            onAction={() => {
              pendingView.current = 'suggest';
            }}
          >
            <Lightbulb size={16} className={iconClass} />
            Suggest a feature
          </RACMenuItem>
          <RACMenuItem
            id='contact-support'
            className={itemClass}
            textValue='Contact support'
            onAction={() => {
              pendingView.current = 'contact';
            }}
          >
            <Mail size={16} className={iconClass} />
            Contact support
          </RACMenuItem>
          <RACMenuItem
            id='keyboard-shortcuts'
            className={itemClass}
            textValue='Keyboard shortcuts'
            onAction={() => {
              pendingView.current = 'shortcuts';
            }}
          >
            <Keyboard size={16} className={iconClass} />
            Keyboard shortcuts
          </RACMenuItem>
        </Menu>
      </MenuTrigger>

      {isPanelView && (
        <>
          <div
            className='fixed inset-0 z-89 design-allow-arbitrary:overlay-z'
            onClick={() => setView(null)}
            aria-hidden
          />
          <div
            role='dialog'
            aria-label={formConfig?.ariaLabel ?? 'Keyboard shortcuts'}
            aria-modal='true'
            className='fixed bottom-16 left-1/2 z-95 -translate-x-1/2 overflow-auto rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) shadow-(--effect-elevation-bottom-100) design-allow-arbitrary:dialog'
            style={{ maxHeight: 'calc(100vh - 100px)' }}
          >
            {formConfig ? (
              <HelpForm
                key={view}
                title={formConfig.title}
                placeholder={formConfig.placeholder}
                onBack={() => setView('menu')}
                onClose={() => setView(null)}
                onSubmit={(text) =>
                  handleSubmit(view as Exclude<HelpView, 'menu' | 'shortcuts' | null>, text)
                }
              />
            ) : (
              <KeyboardShortcuts onClose={() => setView(null)} />
            )}
          </div>
        </>
      )}

      {toastState && (
        <div
          role='status'
          onClick={() => setToastState(null)}
          className='fixed bottom-14 left-1/2 z-96 flex w-fit -translate-x-1/2 cursor-pointer items-center gap-3 rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) px-3 py-3 shadow-(--effect-elevation-bottom-100) design-allow-arbitrary:toast'
        >
          {toastState.type === 'success' ? (
            <CircleCheck
              size={20}
              className='text-(--content-success-default,#22c55e) design-allow-arbitrary:success'
            />
          ) : (
            <FileWarning size={20} className='text-(--content-danger-default)' />
          )}
          <span className='whitespace-nowrap text-xs font-medium text-(--content-neutral-strong)'>
            {toastState.message}
          </span>
        </div>
      )}
    </>
  );
}
