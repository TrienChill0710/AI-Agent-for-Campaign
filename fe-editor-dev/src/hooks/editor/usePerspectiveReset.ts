import { useCallback } from 'react';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { useMockupEditorStore, usePerspectiveSessionStore } from '@/stores/mockup';

const ZERO_PERSPECTIVE = { xRotate: 0, yRotate: 0, zRotate: 0, fov: 0 };

export function usePerspectiveReset() {
  const handleReset = useCallback((): PrintAreaData | null => {
    const baselinePrintArea = usePerspectiveSessionStore.getState().baselinePrintArea;
    if (baselinePrintArea) {
      useMockupEditorStore.getState().setPrintAreas((prev) =>
        prev.map((pa) =>
          pa.id !== baselinePrintArea.id
            ? pa
            : {
                ...pa,
                left: baselinePrintArea.left,
                top: baselinePrintArea.top,
                width: baselinePrintArea.width,
                height: baselinePrintArea.height,
                perspective: {
                  xRotate: baselinePrintArea.perspective.xRotate,
                  yRotate: baselinePrintArea.perspective.yRotate,
                  zRotate: baselinePrintArea.perspective.zRotate,
                  fov: baselinePrintArea.perspective.fov,
                  ...(baselinePrintArea.perspective.cornerDelta
                    ? { cornerDelta: baselinePrintArea.perspective.cornerDelta }
                    : {}),
                },
              },
        ),
      );
      useMockupEditorStore.setState({
        perspectiveValues: {
          xRotate: baselinePrintArea.perspective.xRotate,
          yRotate: baselinePrintArea.perspective.yRotate,
          zRotate: baselinePrintArea.perspective.zRotate,
          fov: baselinePrintArea.perspective.fov,
        },
        perspectiveLiveCorners: null,
      });
      return null;
    }

    const state = useMockupEditorStore.getState();
    const id = state.selectedPrintAreaId;
    const found = id
      ? (Object.values(state.allPrintAreas)
          .flat()
          .find((p) => p.id === id) ?? null)
      : null;

    if (id) {
      state.setPrintAreas((prev) =>
        prev.map((pa) => (pa.id !== id ? pa : { ...pa, perspective: { ...ZERO_PERSPECTIVE } })),
      );
    }
    useMockupEditorStore.setState({
      perspectiveValues: { ...ZERO_PERSPECTIVE },
      perspectiveLiveCorners: null,
    });
    return found;
  }, []);

  const commit = useCallback((printAreaOverride?: PrintAreaData | null) => {
    const state = useMockupEditorStore.getState();
    const found =
      printAreaOverride !== undefined
        ? printAreaOverride
        : (() => {
            const id = state.selectedPrintAreaId;
            return id
              ? (Object.values(state.allPrintAreas)
                  .flat()
                  .find((p) => p.id === id) ?? null)
              : null;
          })();

    usePerspectiveSessionStore.getState().commitFromEditor(
      {
        xRotate: state.perspectiveValues.xRotate,
        yRotate: state.perspectiveValues.yRotate,
        zRotate: state.perspectiveValues.zRotate,
        fov: state.perspectiveValues.fov,
      },
      found
        ? {
            id: found.id,
            left: found.left,
            top: found.top,
            width: found.width,
            height: found.height,
            perspective: {
              xRotate: found.perspective?.xRotate ?? 0,
              yRotate: found.perspective?.yRotate ?? 0,
              zRotate: found.perspective?.zRotate ?? 0,
              fov: found.perspective?.fov ?? 0,
              ...(found.perspective?.cornerDelta
                ? { cornerDelta: found.perspective.cornerDelta }
                : {}),
            },
          }
        : null,
    );
  }, []);

  return { handleReset, commit };
}
