export interface MakeItE2EWarpState {
  getWarpState: () => {
    selectedPrintAreaId: string | null;
    meshHandleCount: number;
    anchorCount: number;
    meshHandles: Array<{ x: number; y: number }>;
    anchors: Array<{ id: string; x: number; y: number }>;
    viewportMeshHandles: Array<{ x: number; y: number }>;
    viewportAnchors: Array<{ id: string; x: number; y: number }>;
    viewportInnerPoint: { x: number; y: number } | null;
  } | null;
}

export interface MakeItE2EWarpActions {
  moveMeshHandle: (index: number, x: number, y: number) => void;
}

declare global {
  interface Window {
    __MAKEIT_E2E__?: MakeItE2EWarpState;
    __MAKEIT_E2E_WARP_ACTIONS__?: MakeItE2EWarpActions;
  }
}
