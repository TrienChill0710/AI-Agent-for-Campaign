import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { MockupCategory } from '@/enums/mockup.enum';
import type { SelectedMockup } from '@/interfaces/mockup.interface';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { createDefaultPrintArea } from '@/types/editor.types';
import { useMockupEditorStore } from '@/stores/mockup/mockupEditorStore';
import { useMockupWorkspaceStore } from '@/stores/mockup/mockupWorkspaceStore';

// US-014 / EDGE-CASES D3 — isSaveDisabled logic:
//   Single mockup: save enabled when the active mockup has >= 1 print area.
//   Multi mockup:  save enabled when at least one mockup has >= 1 print area.
// Gate on print-area existence (length), NOT on artwork (designImage).

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@tanstack/react-query', () => ({
  useMutation: vi.fn(() => ({
    mutate: vi.fn(),
    isPending: false,
    isError: false,
    isSuccess: false,
    isIdle: true,
  })),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock('@/lib/api/sdk.gen', () => ({
  Mockups: { mockupControllerCreate: vi.fn(), mockupControllerUpdate: vi.fn() },
  Upload: { uploadControllerUploadImage: vi.fn() },
}));

vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  mockupControllerFindAllQueryKey: () => ['mockups'],
  mockupControllerFindAllInfiniteQueryKey: () => ['mockups', 'infinite'],
}));

const { useSaveMockup } = await import('@/hooks/mockup/useSaveMockup');

function mockup(overrides: Partial<SelectedMockup> & { id: string }): SelectedMockup {
  return {
    name: `Mockup #${overrides.id}`,
    preview: `/mock/${overrides.id}.png`,
    category: MockupCategory.MENS_CLOTHING,
    productImageId: 1,
    ...overrides,
  };
}

function pa(overrides: Partial<PrintAreaData> & { id: string }): PrintAreaData {
  return { ...createDefaultPrintArea(overrides.id, 500, 500), ...overrides };
}

function seedStore(opts: {
  mockups: SelectedMockup[];
  activeMockupId: string | null;
  allPrintAreas: Record<string, PrintAreaData[]>;
}) {
  useMockupWorkspaceStore.setState({
    selectedMockups: opts.mockups,
    activeMockupId: opts.activeMockupId,
    mockupCounter: opts.mockups.length,
  });
  useMockupEditorStore.setState({ allPrintAreas: opts.allPrintAreas });
}

beforeEach(() => {
  useMockupWorkspaceStore.setState({ selectedMockups: [], activeMockupId: null, mockupCounter: 0 });
  useMockupEditorStore.setState({ allPrintAreas: {} });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('useSaveMockup — isSaveDisabled (US-014 / EDGE-CASES D3)', () => {
  it('is disabled when there are no mockups', () => {
    seedStore({ mockups: [], activeMockupId: null, allPrintAreas: {} });
    const { result } = renderHook(() => useSaveMockup());
    expect(result.current.isSaveDisabled).toBe(true);
  });

  it('is disabled when a single mockup exists but has no print areas', () => {
    seedStore({
      mockups: [mockup({ id: 'm1' })],
      activeMockupId: 'm1',
      allPrintAreas: { m1: [] },
    });
    const { result } = renderHook(() => useSaveMockup());
    expect(result.current.isSaveDisabled).toBe(true);
  });

  it('is enabled when a single mockup has at least one print area (no design image needed)', () => {
    seedStore({
      mockups: [mockup({ id: 'm1' })],
      activeMockupId: 'm1',
      allPrintAreas: { m1: [pa({ id: 'pa1', designImage: undefined })] },
    });
    const { result } = renderHook(() => useSaveMockup());
    expect(result.current.isSaveDisabled).toBe(false);
  });

  it('is disabled when a single mockup has print areas under a non-active key only', () => {
    seedStore({
      mockups: [mockup({ id: 'm1' })],
      activeMockupId: 'm1',
      allPrintAreas: {
        m1: [],
        orphan: [pa({ id: 'pa1' })],
      },
    });
    const { result } = renderHook(() => useSaveMockup());
    expect(result.current.isSaveDisabled).toBe(true);
  });

  it('is enabled in multi-mockup when at least one mockup has a print area', () => {
    seedStore({
      mockups: [mockup({ id: 'm1' }), mockup({ id: 'm2' })],
      activeMockupId: 'm1',
      allPrintAreas: {
        m1: [],
        m2: [pa({ id: 'pa2' })],
      },
    });
    const { result } = renderHook(() => useSaveMockup());
    expect(result.current.isSaveDisabled).toBe(false);
  });

  it('is disabled in multi-mockup when no mockup has any print area', () => {
    seedStore({
      mockups: [mockup({ id: 'm1' }), mockup({ id: 'm2' })],
      activeMockupId: 'm1',
      allPrintAreas: {
        m1: [],
        m2: [],
      },
    });
    const { result } = renderHook(() => useSaveMockup());
    expect(result.current.isSaveDisabled).toBe(true);
  });

  it('reactively updates when a print area is added', () => {
    seedStore({
      mockups: [mockup({ id: 'm1' })],
      activeMockupId: 'm1',
      allPrintAreas: { m1: [] },
    });
    const { result, rerender } = renderHook(() => useSaveMockup());
    expect(result.current.isSaveDisabled).toBe(true);

    act(() => {
      useMockupEditorStore.setState({
        allPrintAreas: { m1: [pa({ id: 'pa1' })] },
      });
    });
    rerender();
    expect(result.current.isSaveDisabled).toBe(false);
  });
});
