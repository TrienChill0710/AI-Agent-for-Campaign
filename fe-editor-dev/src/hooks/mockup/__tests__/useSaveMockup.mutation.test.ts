import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MockupCategory } from '@/enums/mockup.enum';
import type { SelectedMockup } from '@/interfaces/mockup.interface';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { createDefaultPrintArea } from '@/types/editor.types';
import { useMockupEditorStore } from '@/stores/mockup/mockupEditorStore';
import { useMockupWorkspaceStore } from '@/stores/mockup/mockupWorkspaceStore';

const { mockupControllerCreate, mockupControllerUpdate } = vi.hoisted(() => ({
  mockupControllerCreate: vi.fn(),
  mockupControllerUpdate: vi.fn(),
}));

const searchParams = vi.hoisted(() => new URLSearchParams());

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => searchParams,
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/lib/api/sdk.gen', () => ({
  Mockups: {
    mockupControllerCreate,
    mockupControllerUpdate,
  },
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

function renderSaveMockup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return renderHook(() => useSaveMockup(), {
    wrapper: ({ children }) =>
      React.createElement(QueryClientProvider, { client: queryClient }, children),
  });
}

beforeEach(() => {
  searchParams.delete('id');
  searchParams.delete('mockupId');
  useMockupWorkspaceStore.setState({ selectedMockups: [], activeMockupId: null, mockupCounter: 0 });
  useMockupEditorStore.setState({
    allPrintAreas: {},
    allMockupImageTransforms: {},
    allBackgroundTransforms: {},
  });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('useSaveMockup — save all selected mockups (US-014 EC#3)', () => {
  it('creates every selected mockup when not editing', async () => {
    mockupControllerCreate.mockResolvedValue({ data: { id: 99 } });
    useMockupWorkspaceStore.setState({
      selectedMockups: [
        mockup({ id: 'mockup-1', productImageId: 11 }),
        mockup({ id: 'mockup-2', productImageId: 12 }),
      ],
      activeMockupId: 'mockup-1',
      mockupCounter: 2,
    });
    useMockupEditorStore.setState({
      allPrintAreas: { 'mockup-1': [pa({ id: 'pa-1' })], 'mockup-2': [pa({ id: 'pa-2' })] },
    });

    const { result } = renderSaveMockup();
    act(() => {
      result.current.handleSave();
    });

    await waitFor(() => {
      expect(mockupControllerCreate).toHaveBeenCalledTimes(2);
    });
    expect(mockupControllerUpdate).not.toHaveBeenCalled();

    const createBodies = mockupControllerCreate.mock.calls.map((call) => call[0].body);
    expect(createBodies.map((b) => b.name)).toEqual(['Mockup #mockup-1', 'Mockup #mockup-2']);
    expect(createBodies.map((b) => b.productImages[0].productImageId)).toEqual([11, 12]);
    expect(createBodies[0].printAreas).toHaveLength(1);
    expect(createBodies[1].printAreas).toHaveLength(1);
  });

  it('updates the routed mockup in place and creates the added variants', async () => {
    mockupControllerCreate.mockResolvedValue({ data: { id: 99 } });
    mockupControllerUpdate.mockResolvedValue({ data: { id: 42 } });
    searchParams.set('id', '42');

    useMockupWorkspaceStore.setState({
      selectedMockups: [
        mockup({ id: '42', name: 'Existing', productImageId: 5 }),
        mockup({ id: 'mockup-1', productImageId: 7 }),
      ],
      activeMockupId: '42',
      mockupCounter: 1,
    });
    useMockupEditorStore.setState({
      allPrintAreas: {
        '42': [pa({ id: '301' }), pa({ id: 'pa_new' })],
        'mockup-1': [pa({ id: 'pa-new' })],
      },
    });

    const { result } = renderSaveMockup();
    act(() => {
      result.current.handleSave();
    });

    await waitFor(() => {
      expect(mockupControllerUpdate).toHaveBeenCalledTimes(1);
    });
    expect(mockupControllerCreate).toHaveBeenCalledTimes(1);

    expect(mockupControllerUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        path: { id: 42 },
        body: expect.objectContaining({ name: 'Existing' }),
      }),
    );
    const updateBody = mockupControllerUpdate.mock.calls[0][0].body;
    expect(updateBody.printAreas.map((area: { id?: number }) => area.id)).toEqual([301, undefined]);
    const createBody = mockupControllerCreate.mock.calls[0][0].body;
    expect(createBody.name).toBe('Mockup #mockup-1');
    expect(createBody.printAreas[0]).not.toHaveProperty('id');
    expect(createBody.productImages[0].productImageId).toBe(7);
  });

  it('does not call the API when save is disabled (no selected mockups)', async () => {
    const { result } = renderSaveMockup();
    expect(result.current.isSaveDisabled).toBe(true);
    act(() => {
      result.current.handleSave();
    });

    expect(mockupControllerCreate).not.toHaveBeenCalled();
    expect(mockupControllerUpdate).not.toHaveBeenCalled();
  });
});
