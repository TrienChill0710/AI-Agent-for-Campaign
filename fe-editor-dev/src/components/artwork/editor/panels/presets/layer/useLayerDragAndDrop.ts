'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { flushSync } from 'react-dom';
import {
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type DragOverEvent,
  type DragMoveEvent,
} from '@dnd-kit/core';
import { useArtworkEditorActions, useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import toast from '@/components/system/Toast/Toast';
import { toArrayInsertIndex } from '@/lib/artwork/layerPanelOrder';
import { isLayerMaskGroup } from '@makeit-pod/core/artwork/layers/object/schema';
import { getMaskBaseLayer } from '@makeit-pod/core/artwork/layers/object/tree';
import {
  findLayerDeep,
  isLayerGroup,
  getLayerChildren,
  getLayerId,
  detectCrossLayoutTarget,
  type CrossLayoutTarget,
} from './layerUtils';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

/**
 * Quãng đường (px) con trỏ phải LÙI THẬT SỰ khỏi điểm đã vượt biên layout mới
 * thì mới được phép quay về layout vừa rời (travel-latch chống vòng lặp
 * A→B→A). Tính theo toạ độ con trỏ cố định, không theo rect — rect đổi sau
 * mỗi move optimistic nên margin theo vị trí (layerUtils) không đủ chắc.
 */
const CROSS_LAYOUT_TRAVEL = 40;

/**
 * Thời gian (ms) pointer phải ĐỨNG liên tục ở nửa DƯỚI header group (vùng
 * border "thả vào group") thì group mới tự expand — đi ngang qua nhanh khi
 * kéo cross-layout không làm group nở vô tội vạ (dwell-based, kiểu VS Code).
 * Khi timer bắn, kiểm tra lại pointer vẫn ở nửa dưới header CÙNG group.
 */
const GROUP_EXPAND_DWELL_MS = 400;

export interface DropIndicator {
  type: 'line' | 'border';
  position: number;
  height?: number;
  layoutId: string;
  insertIndex?: number;
  targetId?: string;
  /** US-12H: group liên quan tới drop (vào HOẶC ra) — cell group sáng border
   * xanh bất kể hướng kéo; chỉ dùng để hiển thị, không phải quyết định drop. */
  highlightGroupId?: string;
}

interface UseLayerDragAndDropOptions {
  layouts: ArtworkLayoutItem[];
  layerLayoutMap: Map<string, string>;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  setDropIndicator: (indicator: DropIndicator | null) => void;
  onExpandGroup?: (groupId: string) => void;
}

/* ------------------------------------------------------------------ */
/*  useLayerDragAndDrop hook                                            */
/* ------------------------------------------------------------------ */

export function useLayerDragAndDrop({
  layouts,
  layerLayoutMap,
  scrollContainerRef,
  setDropIndicator,
  onExpandGroup,
}: UseLayerDragAndDropOptions) {
  const actions = useArtworkEditorActions();

  const countSiblings = useCallback(
    (layoutId: string, parentGroupId: string | null, movedLayerId: string): number => {
      const rootLayers = layouts.find((l) => String(l.id) === String(layoutId))?.layers ?? [];
      const parent = parentGroupId ? findLayerDeep(rootLayers, parentGroupId)?.layer : null;
      const siblings = parent ? getLayerChildren(parent) : rootLayers;
      const count = siblings.filter(
        (sibling) => getLayerId(sibling as ArtworkPersistedLayer) !== movedLayerId,
      ).length;
      return parent && isLayerMaskGroup(parent) ? count - 1 : count;
    },
    [layouts],
  );

  const { reorderLayerToIndex: reorderToArrayIndex } = actions;
  const reorderLayerToIndex = useCallback(
    (layoutId: string, layerId: string, panelIndex: number) =>
      reorderToArrayIndex(
        layoutId,
        layerId,
        toArrayInsertIndex(countSiblings(layoutId, null, layerId), panelIndex),
      ),
    [reorderToArrayIndex, countSiblings],
  );

  const { moveLayerToGroup: moveToGroupArrayIndex } = actions;
  const moveLayerToGroup = useCallback(
    (layoutId: string, layerId: string, groupId: string, panelIndex: number) =>
      moveToGroupArrayIndex(
        layoutId,
        layerId,
        groupId,
        toArrayInsertIndex(countSiblings(layoutId, groupId, layerId), panelIndex),
      ),
    [moveToGroupArrayIndex, countSiblings],
  );

  const { moveLayerToRoot: moveToRootArrayIndex } = actions;
  const moveLayerToRoot = useCallback(
    (layoutId: string, layerId: string, panelIndex: number) =>
      moveToRootArrayIndex(
        layoutId,
        layerId,
        toArrayInsertIndex(countSiblings(layoutId, null, layerId), panelIndex),
      ),
    [moveToRootArrayIndex, countSiblings],
  );

  const { moveLayerAcrossLayouts: moveAcrossArrayIndex } = actions;
  const moveLayerAcrossLayouts = useCallback(
    (sourceLayoutId: string, targetLayoutId: string, layerId: string, panelIndex: number) =>
      moveAcrossArrayIndex(
        sourceLayoutId,
        targetLayoutId,
        layerId,
        toArrayInsertIndex(countSiblings(targetLayoutId, null, layerId), panelIndex),
      ),
    [moveAcrossArrayIndex, countSiblings],
  );

  const [activeId, setActiveId] = useState<string | null>(null);
  const dragSourceLayoutRef = useRef<string | null>(null);
  const originalLayoutIdRef = useRef<string | null>(null);
  const activeIdRef = useRef<string | null>(null);
  const pointerYRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);
  const rafIdRef = useRef<number | null>(null);
  // Layout đích cross-layout từ lần detect gần nhất — optimistic move + indicator.
  const crossLayoutTargetRef = useRef<CrossLayoutTarget | null>(null);
  // Layout vừa rời trong drag hiện tại (cơ sở khóa hướng cho detectCrossLayoutTarget)
  const crossLayoutBackRef = useRef<string | null>(null);
  // Toạ độ con trỏ (clientY) lúc vừa vượt biên sang layout mới — anchor CỐ ĐỊNH
  // của travel-latch (không đổi theo geometry): quay về layout vừa rời phải
  // LÙI THẬT SỰ ≥ CROSS_LAYOUT_TRAVEL px khỏi điểm này, nên con trỏ đứng yên
  // hoặc dao động quanh biên không bao giờ tạo vòng lặp A→B→A.
  const crossBackAnchorRef = useRef<number | null>(null);
  // Dwell auto-expand: timer + group đang chờ expand (hover border
  // ≥ GROUP_EXPAND_DWELL_MS) — clear khi đổi group/ra khỏi vùng/tắt drag.
  const expandTimerRef = useRef<number | null>(null);
  const expandGroupIdRef = useRef<string | null>(null);
  // Chặn toast "Nested mask groups" spam khi hover liên tục trong 1 lần drag
  const nestedMaskWarnedRef = useRef(false);
  // EC-12H-09: kéo multi-select vào mask stack → block drop; set trong
  // handleDragOver, handleDragEnd nhả chuột tự hủy thao tác
  const multiMaskBlockedRef = useRef(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  // Track pointer position globally during drag
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (isDraggingRef.current) {
        pointerYRef.current = e.clientY;
      }
    };
    window.addEventListener('pointermove', handlePointerMove);
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  // Dọn timer auto-expand khi unmount
  useEffect(
    () => () => {
      if (expandTimerRef.current !== null) {
        window.clearTimeout(expandTimerRef.current);
      }
    },
    [],
  );

  const clearDropIndicator = useCallback(() => {
    setDropIndicator(null);
  }, [setDropIndicator]);

  // US-12H: quyết định drop (type/targetId/insertIndex) — dùng CHUNG cho
  // handleDragOver (render khung xanh/line) và handleDragEnd (thực thi). Vì cả
  // hai đều đi qua hàm này với cùng `over` + `pointerYRef` (vị trí chuột thật
  // liên tục), khung xanh hiển thị khi hover = nơi drop sẽ rơi — không lệch
  // do indicator bị set bởi handleDragOver của row KHÁC (dnd-kit `over`
  // dao động giữa header/child trong lúc kéo).
  const computeDropIndicator = useCallback(
    (overIdStr: string): DropIndicator | null => {
      const layoutId = layerLayoutMap.get(overIdStr);
      if (!layoutId) return null;
      const layout = layouts.find((l) => String(l.id) === layoutId);
      if (!layout) return null;

      const found = findLayerDeep(layout.layers ?? [], overIdStr);
      if (!found) return null;

      const overElement = document.querySelector(`[data-layer-row][data-id="${overIdStr}"]`);
      if (!overElement || !scrollContainerRef.current) {
        return null;
      }

      const currentActiveId = activeIdRef.current;
      const activeInfo = currentActiveId
        ? (() => {
            for (const l of layouts) {
              const f = findLayerDeep(l.layers ?? [], currentActiveId);
              if (f) return f;
            }
            return null;
          })()
        : null;

      const rect = overElement.getBoundingClientRect();
      const scrollRect = scrollContainerRef.current.getBoundingClientRect();
      const relativeTop = rect.top - scrollRect.top + scrollContainerRef.current.scrollTop;
      // Vị trí chuột THỰC tại thời điểm hover (pointerYRef cập nhật liên tục qua
      // window pointermove). KHÔNG dùng event.activatorEvent.clientY — đó là toạ
      // độ lúc BẮT ĐẦU kéo, cố định → khi kéo lên cao, nửa trên/below header tính
      // sai làm drop luôn rơi vào group.
      const cursorY = pointerYRef.current;
      const cursorOffsetY = typeof cursorY === 'number' ? cursorY - rect.top : rect.height / 2;

      const isGroup = isLayerGroup(found.layer);
      const sameLevelTargetId = found.parentGroupId ?? undefined;
      const inTopHalf = cursorOffsetY <= rect.height / 2;

      if (isGroup) {
        // US-12H: hover header của CHÍNH group chứa layer đang kéo → layer đang
        // nằm TRONG group (header là group cha của nó) → luôn là kéo RA khỏi
        // group (line chèn TRƯỚC group, cùng level), KHÔNG bao giờ border.
        // Border "vào group" chỉ có nghĩa khi layer đang kéo NẰM NGOÀI group.
        const activeInsideThisGroup = (() => {
          let cur = activeInfo?.parentGroupId ?? null;
          const seen = new Set<string>();
          while (cur && !seen.has(cur)) {
            seen.add(cur);
            if (String(cur) === String(overIdStr)) return true;
            const g = findLayerDeep(layout.layers ?? [], cur);
            cur = g?.parentGroupId ?? null;
          }
          return false;
        })();

        if (activeInsideThisGroup) {
          const siblings = found.parentGroupId
            ? (() => {
                const gp = findLayerDeep(layout.layers ?? [], found.parentGroupId);
                return gp && isLayerGroup(gp.layer) ? getLayerChildren(gp.layer) : [];
              })()
            : (layout.layers ?? []);
          const siblingIdx = siblings.findIndex(
            (s) => String(getLayerId(s as ArtworkPersistedLayer)) === String(overIdStr),
          );
          return {
            type: 'line',
            position: relativeTop,
            layoutId,
            targetId: sameLevelTargetId,
            insertIndex: siblingIdx >= 0 ? siblingIdx : siblings.length,
            highlightGroupId: overIdStr,
          };
        }
        // Nửa TRÊN header group → chèn layer TRƯỚC group (cùng level với group),
        // không mở rộng nhóm; nửa DƯỚI → thả vào TRONG group (mở rộng để drop).
        if (inTopHalf) {
          return {
            type: 'line',
            position: relativeTop,
            layoutId,
            targetId: sameLevelTargetId,
            highlightGroupId: overIdStr,
          };
        }
        return {
          type: 'border',
          position: relativeTop,
          height: rect.height,
          layoutId,
          targetId: overIdStr,
          highlightGroupId: overIdStr,
        };
      }

      // US-12H: kéo CHILD layer RA KHỎI group — over CHILD ROW ĐẦU TIÊN (hàng
      // sát dưới header) trong khi active đang nằm TRONG group này → drop ra
      // NGOÀI (cùng level với group, chèn ngay TRƯỚC group), thay vì rơi vào
      // group. CHỈ áp dụng khi hover NỬA TRÊN row child đầu — nửa DƯỚI = chèn
      // vào group sau child đầu như cũ (line và drop khớp nhau theo inTopHalf).
      const overParentGroupId = found.parentGroupId;
      let targetId = sameLevelTargetId;
      let exitInsertIndex: number | undefined;
      // Exit-out: line vẽ tại level của group (header group) chứ KHÔNG vẽ trên
      // row child — nơi drop thực sự rơi (trước/sau group) luôn cao hơn 1 cấp.
      let exitLinePosition: number | undefined;

      const isOverFirstChild = (() => {
        if (!overParentGroupId) return false;
        const pg = findLayerDeep(layout.layers ?? [], overParentGroupId);
        if (!pg || !isLayerGroup(pg.layer)) return false;
        const children = getLayerChildren(pg.layer);
        return children.length > 0 && String(getLayerId(children[0])) === overIdStr;
      })();

      const isActiveInsideGroup = (() => {
        if (!overParentGroupId) return false;
        let cur = activeInfo?.parentGroupId ?? null;
        const seen = new Set<string>();
        while (cur && !seen.has(cur)) {
          seen.add(cur);
          if (String(cur) === String(overParentGroupId)) return true;
          const g = findLayerDeep(layout.layers ?? [], cur);
          cur = g?.parentGroupId ?? null;
        }
        return false;
      })();

      if (overParentGroupId && isOverFirstChild && isActiveInsideGroup && inTopHalf) {
        const pg = findLayerDeep(layout.layers ?? [], overParentGroupId);
        // Drop ra ngoài: cùng level với group (root nếu group ở root).
        targetId = pg?.parentGroupId ?? undefined;
        // Vị trí chèn: NGAY TRƯỚC group trong danh sách sibling cùng level.
        const siblings = pg?.parentGroupId
          ? (() => {
              const gp = findLayerDeep(layout.layers ?? [], pg.parentGroupId);
              return gp && isLayerGroup(gp.layer) ? getLayerChildren(gp.layer) : [];
            })()
          : (layout.layers ?? []);
        const siblingIdx = siblings.findIndex(
          (s) => String(getLayerId(s as ArtworkPersistedLayer)) === String(overParentGroupId),
        );
        exitInsertIndex = siblingIdx >= 0 ? siblingIdx : siblings.length;
        // Line vẽ tại header group (vị trí trước group = nơi drop) — không vẽ
        // trên row child (lệch 1 cấp).
        const pgEl = document.querySelector(`[data-layer-row][data-id="${overParentGroupId}"]`);
        exitLinePosition = pgEl
          ? pgEl.getBoundingClientRect().top - scrollRect.top + scrollContainerRef.current.scrollTop
          : relativeTop;
      } else if (!inTopHalf) {
        // Base row của mask group (row tận cùng) — thả NỬA DƯỚI nghĩa là kéo
        // layer RA KHỎI mask về CÙNG LEVEL với mask (root nếu mask ở root),
        // NGAY SAU mask — chứ không về cuối root của layout (lệch 1–2 cấp so
        // với line đã vẽ). Base row có parent = mask nên mặc định sẽ vào nhóm.
        const parentGroup = findLayerDeep(layout.layers ?? [], overParentGroupId ?? '');
        const base =
          parentGroup && isLayerMaskGroup(parentGroup.layer)
            ? getMaskBaseLayer(parentGroup.layer)
            : null;
        if (base && String(base.id) === String(overIdStr) && parentGroup) {
          targetId = parentGroup.parentGroupId ?? undefined;
          const siblings = parentGroup.parentGroupId
            ? (() => {
                const gp = findLayerDeep(layout.layers ?? [], parentGroup.parentGroupId);
                return gp && isLayerGroup(gp.layer) ? getLayerChildren(gp.layer) : [];
              })()
            : (layout.layers ?? []);
          const siblingIdx = siblings.findIndex(
            (s) => String(getLayerId(s as ArtworkPersistedLayer)) === String(overParentGroupId),
          );
          exitInsertIndex = siblingIdx >= 0 ? siblingIdx + 1 : siblings.length;
        }
      }

      return {
        type: 'line',
        position: exitLinePosition ?? (inTopHalf ? relativeTop : relativeTop + rect.height),
        layoutId,
        targetId,
        // US-12H: bất kỳ drop nào liên quan group (vào HOẶC ra qua child row)
        // → group header cell sáng border xanh.
        ...(overParentGroupId ? { highlightGroupId: overParentGroupId } : {}),
        ...(exitInsertIndex !== undefined ? { insertIndex: exitInsertIndex } : {}),
      };
    },
    [layouts, layerLayoutMap, scrollContainerRef],
  );

  // Custom collision: only detect within same layout
  const sameLayoutCollisionDetection = useCallback(
    (args: Parameters<typeof closestCenter>[0]) => {
      const sourceLayout = dragSourceLayoutRef.current;
      if (!sourceLayout) return closestCenter(args);

      const sameLayout = args.droppableContainers.filter(
        (c) => layerLayoutMap.get(c.id.toString()) === sourceLayout,
      );

      if (sameLayout.length === 0) return [];
      return closestCenter({ ...args, droppableContainers: sameLayout });
    },
    [layerLayoutMap],
  );

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const activeIdStr = event.active.id.toString();
      const sourceLayout = layerLayoutMap.get(activeIdStr) ?? null;
      dragSourceLayoutRef.current = sourceLayout;
      originalLayoutIdRef.current = sourceLayout;
      activeIdRef.current = activeIdStr;
      setActiveId(activeIdStr);
      pointerYRef.current = null;
      isDraggingRef.current = true;
      nestedMaskWarnedRef.current = false;
      crossLayoutTargetRef.current = null;
      crossLayoutBackRef.current = null;
      crossBackAnchorRef.current = null;
      if (expandTimerRef.current !== null) {
        window.clearTimeout(expandTimerRef.current);
        expandTimerRef.current = null;
      }
      expandGroupIdRef.current = null;
    },
    [layerLayoutMap],
  );

  const handleDragMove = useCallback(
    (_event: DragMoveEvent) => {
      if (rafIdRef.current !== null) return;

      rafIdRef.current = requestAnimationFrame(() => {
        rafIdRef.current = null;
        const sourceLayout = dragSourceLayoutRef.current;
        const currentActiveId = activeIdRef.current;
        if (!sourceLayout || !currentActiveId) return;

        // MOVE OPTIMISTIC khi kéo qua layout — giữ tính năng "nhường chỗ":
        // layer + giao diện layout đích tự tạo khoảng trống NGAY khi kéo sang
        // (layer vốn có trong layout đích bị đẩy xuống / layout trống hiện vị
        // trí sẽ thả). Vòng lặp A→B→A bị chặn bằng TRAVEL-LATCH: quay về
        // layout vừa rời (`crossLayoutBackRef`) chỉ được phép sau khi con trỏ
        // LÙI THẬT SỰ ≥ CROSS_LAYOUT_TRAVEL px khỏi điểm đã vượt biên (anchor
        // cố định theo toạ độ con trỏ, KHÔNG theo rect — rect thay đổi sau mỗi
        // move optimistic nên ngưỡng theo vị trí dễ bị phá). Con trỏ đứng
        // yên/gần biên sẽ KHÔNG BAO GIỜ lật ngược.
        const cursorY = pointerYRef.current;
        const target = detectCrossLayoutTarget(
          sourceLayout,
          cursorY,
          scrollContainerRef.current,
          layouts,
        );

        const back = crossLayoutBackRef.current;
        const anchor = crossBackAnchorRef.current;
        const latched =
          target !== null &&
          back !== null &&
          anchor !== null &&
          target.layoutId === back &&
          typeof cursorY === 'number' &&
          Math.abs(cursorY - anchor) < CROSS_LAYOUT_TRAVEL;

        if (target && target.layoutId !== sourceLayout && !latched) {
          const prev = crossLayoutTargetRef.current;
          if (!prev || prev.layoutId !== target.layoutId) {
            crossLayoutBackRef.current = sourceLayout;
            crossBackAnchorRef.current = cursorY;
          }
          flushSync(() => {
            moveLayerAcrossLayouts(
              sourceLayout,
              target.layoutId,
              currentActiveId,
              target.insertIndex,
            );
          });
          dragSourceLayoutRef.current = target.layoutId;
          crossLayoutTargetRef.current = target;
          setDropIndicator({
            type: 'line',
            position: target.indicatorTop,
            layoutId: target.layoutId,
          });
        } else {
          // Pointer ngoài vùng layout khác / đang trong vùng latch → quên
          // target cross; line cũ sẽ bị xoá/ghi đè bởi handleDragOver kế tiếp.
          crossLayoutTargetRef.current = null;
        }
      });
    },
    [layouts, scrollContainerRef, moveLayerAcrossLayouts, setDropIndicator],
  );

  const handleDragOver = useCallback(
    (event: DragOverEvent) => {
      const { over } = event;
      const sourceLayout = dragSourceLayoutRef.current;
      if (!sourceLayout) {
        clearDropIndicator();
        return;
      }

      // US-12H: pointer đang ở LAYOUT KHÁC (cross-layout active) — indicator
      // cross-layout đã được set bởi handleDragMove; KHÔNG ghi đè bằng logic
      // same-layout (dnd-kit `over` vẫn trỏ row layout nguồn do collision filter,
      // tính tiếp sẽ đè indicator cross sai vị trí).
      if (crossLayoutTargetRef.current) {
        return;
      }

      // Pointer THỰC SỰ đang ở layout khác nhưng RAF chưa kịp set
      // crossLayoutTargetRef (chênh lệch 1 frame) — không vẽ same-layout
      // indicator (kèm highlightGroupId) vì sẽ làm border group NHÁY qua lại
      // giữa cross line (không highlight) và same-layout indicator (có highlight).
      const otherLayout = detectCrossLayoutTarget(
        sourceLayout,
        pointerYRef.current,
        scrollContainerRef.current,
        layouts,
      );
      if (otherLayout) {
        return;
      }

      // Same-layout collision via @dnd-kit's over target
      if (!over) {
        clearDropIndicator();
        return;
      }

      const overIdStr = over.id.toString();
      const layoutId = layerLayoutMap.get(overIdStr);
      if (!layoutId) {
        clearDropIndicator();
        return;
      }

      const layout = layouts.find((l) => String(l.id) === layoutId);
      if (!layout) {
        clearDropIndicator();
        return;
      }

      const found = findLayerDeep(layout.layers ?? [], overIdStr);
      if (!found) {
        clearDropIndicator();
        return;
      }

      // R-L18: cấm lồng mask group vào mask group khác — chặn drop + toast
      const currentActiveId = activeIdRef.current;
      const activeInfo = currentActiveId
        ? (() => {
            for (const l of layouts) {
              const f = findLayerDeep(l.layers ?? [], currentActiveId);
              if (f) return f;
            }
            return null;
          })()
        : null;
      const activeLayer = activeInfo?.layer ?? null;
      if (isLayerMaskGroup(found.layer) && activeLayer && isLayerMaskGroup(activeLayer)) {
        clearDropIndicator();
        if (!nestedMaskWarnedRef.current) {
          nestedMaskWarnedRef.current = true;
          toast.danger('Nested mask groups are not supported');
        }
        return;
      }

      // EC-12H-09: kéo MULTI-select vào mask stack → block drop (not-allowed,
      // nhả chuột tự hủy). Không toast — chỉ clear indicator.
      const isMultiDrag = currentActiveId
        ? (() => {
            const s = useArtworkEditorStore.getState();
            return (
              s.selectedLayers.length > 1 &&
              s.selectedLayers.some((sl) => String(sl.id) === String(currentActiveId))
            );
          })()
        : false;
      if (isMultiDrag && isLayerMaskGroup(found.layer)) {
        clearDropIndicator();
        multiMaskBlockedRef.current = true;
        return;
      }
      multiMaskBlockedRef.current = false;

      const indicator = computeDropIndicator(overIdStr);
      if (!indicator) {
        clearDropIndicator();
        return;
      }
      setDropIndicator(indicator);
      // US-12H: auto-expand group khi HOVER LÂU ở nửa DƯỚI header (border) —
      // dwell ≥ GROUP_EXPAND_DWELL_MS (kiểu VS Code tree-DnD). Đi ngang qua
      // nhanh khi kéo cross-layout không làm group nở; khi timer bắn thì kiểm
      // tra lại pointer vẫn ở nửa dưới header CÙNG group mới expand (tự vô
      // hiệu nếu đã rê khỏi chỗ — kể cả khi đã sang layout khác).
      if (indicator.type === 'border') {
        if (expandGroupIdRef.current !== overIdStr) {
          if (expandTimerRef.current !== null) {
            window.clearTimeout(expandTimerRef.current);
            expandTimerRef.current = null;
          }
          expandGroupIdRef.current = overIdStr;
          expandTimerRef.current = window.setTimeout(() => {
            expandTimerRef.current = null;
            const el = document.querySelector(`[data-layer-row][data-id="${overIdStr}"]`);
            const y = pointerYRef.current;
            if (el && y !== null) {
              const r = el.getBoundingClientRect();
              if (y > r.top + r.height / 2) onExpandGroup?.(overIdStr);
            }
          }, GROUP_EXPAND_DWELL_MS);
        }
      } else if (expandGroupIdRef.current !== null) {
        if (expandTimerRef.current !== null) {
          window.clearTimeout(expandTimerRef.current);
          expandTimerRef.current = null;
        }
        expandGroupIdRef.current = null;
      }
    },
    [
      layouts,
      layerLayoutMap,
      scrollContainerRef,
      setDropIndicator,
      clearDropIndicator,
      onExpandGroup,
      computeDropIndicator,
    ],
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      setActiveId(null);
      clearDropIndicator();
      isDraggingRef.current = false;
      if (expandTimerRef.current !== null) {
        window.clearTimeout(expandTimerRef.current);
        expandTimerRef.current = null;
      }
      expandGroupIdRef.current = null;

      // EC-12H-09: multi-select kéo qua mask stack bị block — nhả chuột tự hủy
      if (multiMaskBlockedRef.current) {
        multiMaskBlockedRef.current = false;
        return;
      }

      const { active, over } = event;

      const activeIdStr = active.id.toString();
      const activeLayoutIdVal = layerLayoutMap.get(activeIdStr);
      if (!activeLayoutIdVal) return;

      // Cross-layout: layer đã được optimistic-move tới layout đích ngay khi kéo
      // sang (handleDragMove) nên ở đây `activeLayoutIdVal` thường đã bằng
      // crossTarget.layoutId → không move lại. Fallback dưới chỉ chạy khi drop
      // quá nhanh (chưa có frame detect nào) — CHỈ khi layer CHƯA từng được
      // optimistic-move (vẫn còn ở layout gốc). Nếu đã move sang layout khác rồi
      // mà fallback chạy, detect ở toạ độ thả (user hay nhấc chuột lên khi thả)
      // có thể trả về layout gốc → move NGƯỢC (bay về) — sai.
      let crossTarget = crossLayoutTargetRef.current;
      crossLayoutTargetRef.current = null;
      if (!crossTarget && originalLayoutIdRef.current === activeLayoutIdVal) {
        crossTarget = detectCrossLayoutTarget(
          activeLayoutIdVal,
          pointerYRef.current,
          scrollContainerRef.current,
          layouts,
        );
      }
      if (crossTarget && crossTarget.layoutId !== activeLayoutIdVal) {
        moveLayerAcrossLayouts(
          activeLayoutIdVal,
          crossTarget.layoutId,
          activeIdStr,
          crossTarget.insertIndex,
        );
        return;
      }

      if (!over) return;

      const overIdStr = over.id.toString();
      // Tránh drop group vào chính nó hoặc vào descendant của nó
      if (activeIdStr === overIdStr) return;

      const overLayoutIdVal = layerLayoutMap.get(overIdStr);
      if (!overLayoutIdVal) return;

      // Phòng thủ: over ở layout khác mà crossTarget chưa kịp detect
      // (không move — tránh move kép / vị trí sai).
      if (activeLayoutIdVal !== overLayoutIdVal) {
        return;
      }

      // Ngăn group tự thả vào descendant của nó (tạo vòng) — group cũng là cha như layout
      const activeFound = findLayerDeep(
        layouts.find((l) => String(l.id) === activeLayoutIdVal)?.layers ?? [],
        activeIdStr,
      );
      if (activeFound && isLayerGroup(activeFound.layer)) {
        const descendantIds: string[] = [];
        const collect = (children: ArtworkPersistedLayer[]) => {
          for (const c of children) {
            descendantIds.push(getLayerId(c));
            if (isLayerGroup(c)) collect(getLayerChildren(c));
          }
        };
        collect(getLayerChildren(activeFound.layer));
        if (descendantIds.includes(overIdStr)) return;
      }

      // US-12H: tính LẠI quyết định drop từ `event.over` TẠI THỜI ĐIỂM THẢ bằng
      // CHÍNH hàm handleDragOver dùng (computeDropIndicator) → khung xanh hiển
      // thị khi hover = nơi drop rơi. KHÔNG dùng indicator của lần hover TRƯỚC
      // (lưu trong state) vì dnd-kit `over` có thể dao động giữa
      // header/child trong lúc kéo → indicator cũ lệch với `over` lúc thả.
      const currentDrop = computeDropIndicator(overIdStr);

      const isDropOnBorder = currentDrop?.type === 'border';

      if (isDropOnBorder) {
        moveLayerToGroup(overLayoutIdVal, activeIdStr, overIdStr, 0);
        onExpandGroup?.(overIdStr);
      } else {
        // Line-drop: TIN THEO INDICATOR (currentDrop.targetId) — dnd-kit `over`
        // lúc drop có thể đã trỏ vào row khác (header bị đẩy xuống/group expand)
        // nên nếu tự derive lại từ overInfo.parentGroupId sẽ đưa layer vào nhầm
        // trong group. targetId = parent group đích (undefined = root level).
        const targetParentGroupId = currentDrop?.targetId ?? null;
        // US-12H: exit-first-child (kéo child ra khỏi group qua child đầu) set
        // sẵn insertIndex = vị trí TRƯỚC group trong sibling list — dùng thẳng,
        // không scan lại theo pointerY (pointer lúc đó đang trên child row nên
        // scan sẽ đặt layer SAU group thay vì TRƯỚC).
        const explicitIndex = currentDrop?.insertIndex;
        const siblingLayers = targetParentGroupId
          ? (() => {
              const parentGroup = findLayerDeep(
                layouts.find((l) => String(l.id) === overLayoutIdVal)?.layers ?? [],
                targetParentGroupId,
              );
              return parentGroup && isLayerGroup(parentGroup.layer)
                ? getLayerChildren(parentGroup.layer)
                : [];
            })()
          : (layouts.find((l) => String(l.id) === overLayoutIdVal)?.layers ?? []);

        const pointerY = pointerYRef.current;
        let insertIndex: number;
        if (typeof explicitIndex === 'number' && explicitIndex >= 0) {
          insertIndex = explicitIndex;
        } else if (pointerY !== null && scrollContainerRef.current) {
          let nonDraggedIdx = 0;
          insertIndex = siblingLayers.length;
          let found = false;
          for (let i = 0; i < siblingLayers.length; i++) {
            const lid = getLayerId(siblingLayers[i] as ArtworkPersistedLayer);
            if (lid === activeIdStr) continue;
            const el = document.querySelector(`[data-layer-row][data-id="${lid}"]`);
            if (!el) {
              nonDraggedIdx++;
              continue;
            }
            const rect = el.getBoundingClientRect();
            if (pointerY < rect.top + rect.height / 2) {
              insertIndex = nonDraggedIdx;
              found = true;
              break;
            }
            nonDraggedIdx++;
            insertIndex = nonDraggedIdx;
          }
          if (!found) insertIndex = nonDraggedIdx;
        } else {
          const fallbackIndex = siblingLayers.findIndex(
            (s) => getLayerId(s as ArtworkPersistedLayer) === overIdStr,
          );
          insertIndex = fallbackIndex >= 0 ? fallbackIndex : siblingLayers.length;
          const activeIdx = siblingLayers.findIndex(
            (s) => getLayerId(s as ArtworkPersistedLayer) === activeIdStr,
          );
          if (activeIdx !== -1 && activeIdx < fallbackIndex) insertIndex -= 1;
        }

        if (targetParentGroupId) {
          moveLayerToGroup(overLayoutIdVal, activeIdStr, targetParentGroupId, insertIndex);
          onExpandGroup?.(targetParentGroupId);
        } else {
          const activeInfo = findLayerDeep(
            layouts.find((l) => String(l.id) === overLayoutIdVal)?.layers ?? [],
            activeIdStr,
          );
          if (activeInfo?.parentGroupId) {
            moveLayerToRoot(overLayoutIdVal, activeIdStr, insertIndex);
          } else {
            reorderLayerToIndex(overLayoutIdVal, activeIdStr, insertIndex);
          }
        }
      }
    },
    [
      layouts,
      layerLayoutMap,
      scrollContainerRef,
      clearDropIndicator,
      reorderLayerToIndex,
      moveLayerToGroup,
      moveLayerToRoot,
      moveLayerAcrossLayouts,
      onExpandGroup,
      computeDropIndicator,
    ],
  );

  // Escape key to cancel drag — move layer back to original layout
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (rafIdRef.current !== null) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
        const currentLayout = dragSourceLayoutRef.current;
        const originalLayout = originalLayoutIdRef.current;
        const currentActiveId = activeIdRef.current;
        if (
          currentLayout &&
          originalLayout &&
          currentActiveId &&
          currentLayout !== originalLayout
        ) {
          moveLayerAcrossLayouts(currentLayout, originalLayout, currentActiveId, 0);
        }
        setActiveId(null);
        activeIdRef.current = null;
        clearDropIndicator();
        isDraggingRef.current = false;
        if (expandTimerRef.current !== null) {
          window.clearTimeout(expandTimerRef.current);
          expandTimerRef.current = null;
        }
        expandGroupIdRef.current = null;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [clearDropIndicator, moveLayerAcrossLayouts]);

  return {
    activeId,
    sensors,
    sameLayoutCollisionDetection,
    handleDragStart,
    handleDragMove,
    handleDragOver,
    handleDragEnd,
  };
}
