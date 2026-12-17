import { beforeEach, describe, expect, it } from 'vitest';
import { useObjectStore } from '@/stores/artwork/objectStore';
import { nextFolderName } from '@/stores/artwork/objectStore.utils';

const store = () => useObjectStore.getState();

beforeEach(() => {
  useObjectStore.setState({ onboardingSeen: false, onboardingStep: 0 });
  window.localStorage.clear();
});

describe('nextFolderName', () => {
  it('returns "New Folder" when there is no conflict', () => {
    expect(nextFolderName(new Set())).toBe('New Folder');
  });

  it('increments suffix when names already exist', () => {
    expect(nextFolderName(new Set(['New Folder']))).toBe('New Folder (1)');
    expect(nextFolderName(new Set(['New Folder', 'New Folder (1)']))).toBe('New Folder (2)');
  });
});

describe('onboarding sequence', () => {
  it('begins onboarding and advances through steps then marks seen', () => {
    expect(store().onboardingSeen).toBe(false);

    store().beginOnboarding();
    expect(store().onboardingStep).toBe(1);

    store().advanceOnboarding();
    expect(store().onboardingStep).toBe(2);
    expect(store().onboardingSeen).toBe(false);

    store().advanceOnboarding();
    expect(store().onboardingStep).toBe(0);
    expect(store().onboardingSeen).toBe(true);
    expect(window.localStorage.getItem('artwork:object-onboarding-seen')).toBe('true');
  });

  it('does not begin onboarding again once seen', () => {
    store().markOnboardingSeen();
    store().beginOnboarding();
    expect(store().onboardingStep).toBe(0);
  });
});
