import type { MockupCategory } from '@/enums/mockup.enum';
import type { SelectedMockup, TemplateImage } from '@/interfaces/mockup.interface';
import { MOCK_IMAGES } from '@/mocks/mockup';
import { useMockupEditorStore, useMockupWorkspaceStore } from '@/stores/mockup';

export function getTemplatesByCategory(category: MockupCategory): TemplateImage[] {
  return MOCK_IMAGES.filter((img) => img.category === category);
}

export function getTemplatesByIds(ids: string[]): TemplateImage[] {
  return MOCK_IMAGES.filter((img) => ids.includes(img.id));
}

export function getAllTemplates(): TemplateImage[] {
  return MOCK_IMAGES;
}

export function searchTemplates(query: string): TemplateImage[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return MOCK_IMAGES.filter((img) => img.name.toLowerCase().includes(q));
}

export function isMockupEditorPath(pathname: string | undefined): boolean {
  if (!pathname) return false;
  return pathname === '/mockup/editor' || pathname.startsWith('/mockup/editor/');
}

/** Append mockups to the workspace, skipping ids that are already present. */
export function appendUniqueMockups(mockups: SelectedMockup[]) {
  useMockupWorkspaceStore.getState().setSelectedMockups((prev) => {
    const existingIds = new Set(prev.map((m) => m.id));
    const uniqueNew = mockups.filter((m) => !existingIds.has(m.id));
    return [...prev, ...uniqueNew];
  });
}

/** Activate a mockup and load it into the editor canvas. */
export function activateMockup(mockupId: string, preview: string) {
  useMockupWorkspaceStore.getState().setActiveMockupId(mockupId);
  // setActiveMockupId sets replacedMockupImage to the previous mockup's
  // preview to drive a reveal animation, but useMockupRevealAnimation
  // (the hook that clears it) is dead code. Without clearing it here,
  // the canvas keeps showing the old mockup until the user re-selects.
  // Also set currentMockupImageUrl so the editor loads the new mockup's
  // image immediately (useMockupSelect does this on carousel switch).
  useMockupEditorStore.setState({
    currentMockupImageUrl: preview,
    replacedMockupImage: null,
    revealAnimation: { isAnimating: false, previousImageUrl: null, newImageUrl: null },
    selectedNodeId: null,
    selectedPrintAreaId: null,
    selectedPrintAreaIds: [],
    isPrintAreaSelected: false,
    selectedLayerType: null,
  });
}
