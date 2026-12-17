import { beforeEach, describe, expect, it } from 'vitest';
import { MockupCategory } from '@/enums/mockup.enum';
import type { SelectedMockup } from '@/interfaces/mockup.interface';
import { useMockupEditorStore } from '@/stores/mockup/mockupEditorStore';
import { useMockupWorkspaceStore } from '@/stores/mockup/mockupWorkspaceStore';

// US-009, US-010, US-015, US-016 — workspace store actions

function mockup(overrides: Partial<SelectedMockup> & { id: string }): SelectedMockup {
  return {
    name: `Mockup #${overrides.id}`,
    preview: `/mock/${overrides.id}.png`,
    category: MockupCategory.MENS_CLOTHING,
    ...overrides,
  };
}

function seedMockups(items: SelectedMockup[], activeId: string | null = null) {
  useMockupWorkspaceStore.setState({
    selectedMockups: items,
    activeMockupId: activeId,
    mockupCounter: items.length,
  });
  useMockupEditorStore.setState({
    revealAnimation: { isAnimating: false, previousImageUrl: null, newImageUrl: null },
  });
}

const ws = () => useMockupWorkspaceStore.getState();
const ed = () => useMockupEditorStore.getState();

beforeEach(() => {
  seedMockups([]);
});

describe('setSelectedMockups', () => {
  it('sets the list directly when given an array', () => {
    const items = [mockup({ id: 'm1' }), mockup({ id: 'm2' })];
    ws().setSelectedMockups(items);
    expect(ws().selectedMockups).toEqual(items);
  });

  it('accepts a function updater', () => {
    ws().setSelectedMockups([mockup({ id: 'm1' })]);
    ws().setSelectedMockups((prev) => [...prev, mockup({ id: 'm2' })]);
    expect(ws().selectedMockups.map((m) => m.id)).toEqual(['m1', 'm2']);
  });
});

describe('setActiveMockupId (US-009)', () => {
  it('sets activeMockupId to the given id', () => {
    seedMockups([mockup({ id: 'm1' }), mockup({ id: 'm2' })], 'm1');
    ws().setActiveMockupId('m2');
    expect(ws().activeMockupId).toBe('m2');
  });

  it('is a no-op when the id is the same as current', () => {
    seedMockups([mockup({ id: 'm1' })], 'm1');
    ws().setActiveMockupId('m1');
    expect(ws().activeMockupId).toBe('m1');
  });

  it('triggers reveal animation when switching between two known mockups', () => {
    seedMockups(
      [mockup({ id: 'm1', preview: '/a.png' }), mockup({ id: 'm2', preview: '/b.png' })],
      'm1',
    );
    ws().setActiveMockupId('m2');
    const ra = ed().revealAnimation;
    expect(ra.isAnimating).toBe(true);
    expect(ra.previousImageUrl).toBe('/a.png');
    expect(ra.newImageUrl).toBe('/b.png');
  });

  it('does not trigger animation when one of the mockups is missing', () => {
    seedMockups([mockup({ id: 'm1', preview: '/a.png' })], 'm1');
    ws().setActiveMockupId('m2');
    expect(ed().revealAnimation.isAnimating).toBe(false);
  });
});

describe('incrementMockupCounter (US-010)', () => {
  it('increments by 1 and returns the new value', () => {
    seedMockups([mockup({ id: 'm1' })]);
    expect(ws().mockupCounter).toBe(1);
    const next = ws().incrementMockupCounter();
    expect(next).toBe(2);
    expect(ws().mockupCounter).toBe(2);
  });

  it('does not reset on delete — counter only goes up', () => {
    seedMockups([mockup({ id: 'm1' }), mockup({ id: 'm2' })]);
    ws().incrementMockupCounter(); // 3
    ws().deleteMockup('m2');
    expect(ws().mockupCounter).toBe(3);
  });
});

describe('renameMockup (US-015)', () => {
  it('updates the name of the matching mockup', () => {
    seedMockups([mockup({ id: 'm1', name: 'Old' }), mockup({ id: 'm2', name: 'Keep' })]);
    ws().renameMockup('m1', 'New Name');
    expect(ws().selectedMockups.find((m) => m.id === 'm1')?.name).toBe('New Name');
    expect(ws().selectedMockups.find((m) => m.id === 'm2')?.name).toBe('Keep');
  });

  it('is a no-op when the id is not found', () => {
    seedMockups([mockup({ id: 'm1', name: 'Old' })]);
    ws().renameMockup('nonexistent', 'X');
    expect(ws().selectedMockups).toHaveLength(1);
    expect(ws().selectedMockups[0].name).toBe('Old');
  });

  it('allows duplicate names', () => {
    seedMockups([mockup({ id: 'm1', name: 'A' }), mockup({ id: 'm2', name: 'B' })]);
    ws().renameMockup('m2', 'A');
    expect(ws().selectedMockups.every((m) => m.name === 'A')).toBe(true);
  });
});

describe('deleteMockup (US-016)', () => {
  it('removes the mockup from the list', () => {
    seedMockups([mockup({ id: 'm1' }), mockup({ id: 'm2' })], 'm1');
    ws().deleteMockup('m2');
    expect(ws().selectedMockups.map((m) => m.id)).toEqual(['m1']);
  });

  it('switches active to the next mockup when deleting the active one', () => {
    seedMockups([mockup({ id: 'm1' }), mockup({ id: 'm2' }), mockup({ id: 'm3' })], 'm2');
    ws().deleteMockup('m2');
    expect(ws().activeMockupId).toBe('m3');
  });

  it('switches active to the previous mockup when deleting the last one', () => {
    seedMockups([mockup({ id: 'm1' }), mockup({ id: 'm2' })], 'm2');
    ws().deleteMockup('m2');
    expect(ws().activeMockupId).toBe('m1');
  });

  it('leaves activeMockupId as-is when the list becomes empty', () => {
    seedMockups([mockup({ id: 'm1' })], 'm1');
    ws().deleteMockup('m1');
    expect(ws().selectedMockups).toEqual([]);
    expect(ws().activeMockupId).toBe('m1');
  });

  it('does not change activeMockupId when deleting a non-active mockup', () => {
    seedMockups([mockup({ id: 'm1' }), mockup({ id: 'm2' })], 'm1');
    ws().deleteMockup('m2');
    expect(ws().activeMockupId).toBe('m1');
  });
});
