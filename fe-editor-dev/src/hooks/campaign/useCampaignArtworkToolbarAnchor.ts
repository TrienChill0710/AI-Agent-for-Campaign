import type Konva from 'konva';
import { CAMPAIGN_TOOLBAR_GAP } from '@/constants/campaign.constants';
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from 'react';

const EDGE_PADDING = 4;
const PANEL_GAP = 8;
const SCROLLER_FADE = 48;

interface UseCampaignArtworkToolbarAnchorParams {
  stageRef: RefObject<Konva.Stage | null>;
  toolbarRef?: RefObject<HTMLDivElement | null>;
  nodeId: string | null;
  scale: number;
  layoutKey?: string;
}

export function useCampaignArtworkToolbarAnchor({
  stageRef,
  toolbarRef,
  nodeId,
  scale,
  layoutKey = '',
}: UseCampaignArtworkToolbarAnchorParams) {
  const frameRef = useRef<number | null>(null);

  const applyAnchor = useCallback(() => {
    frameRef.current = null;
    const el = toolbarRef?.current;
    if (!el) return;

    const stage = stageRef.current;
    const node = stage && nodeId ? stage.findOne(`#${nodeId}`) : null;
    const preview = el.dataset.previewFor
      ? document.querySelector(`[data-mockup-preview="${CSS.escape(el.dataset.previewFor)}"]`)
      : null;
    el.style.display = '';
    const layer = el.offsetParent;
    if (!stage || !node || !preview || !layer) {
      el.style.display = 'none';
      return;
    }

    const rect = node.getClientRect({ relativeTo: stage });
    const previewBox = preview.getBoundingClientRect();
    const layerBox = layer.getBoundingClientRect();
    const scroller = preview.closest('[data-adjust-scroller]')?.getBoundingClientRect();
    const modal = (el.closest('[role="dialog"]') ?? layer).getBoundingClientRect();

    const artworkTop = previewBox.top + rect.y * scale;
    const artworkBottom = artworkTop + rect.height * scale;
    if (
      scroller &&
      (artworkBottom < scroller.top + SCROLLER_FADE || artworkTop > scroller.bottom)
    ) {
      el.style.display = 'none';
      return;
    }

    const toolbarBar = el.querySelector<HTMLElement>('[role="toolbar"]');
    const panel = el.querySelector<HTMLElement>('[data-adjust-panel]');
    const width = el.offsetWidth;
    const height = toolbarBar?.offsetHeight ?? el.offsetHeight;

    const originX = previewBox.left - layerBox.left;
    const originY = previewBox.top - layerBox.top;
    const minX = modal.left - layerBox.left + EDGE_PADDING;
    const maxX = modal.right - layerBox.left - EDGE_PADDING;
    const minY = modal.top - layerBox.top + EDGE_PADDING;
    const maxY = modal.bottom - layerBox.top - EDGE_PADDING;

    const center = originX + (rect.x + rect.width / 2) * scale;
    const left = Math.min(
      Math.max(center, minX + width / 2),
      Math.max(minX + width / 2, maxX - width / 2),
    );

    const aboveBottom = originY + rect.y * scale - CAMPAIGN_TOOLBAR_GAP;
    const belowTop = originY + (rect.y + rect.height) * scale + CAMPAIGN_TOOLBAR_GAP;
    let side: 'above' | 'below' = 'above';
    let toolbarTop = aboveBottom - height;
    if (toolbarTop < minY) {
      if (belowTop + height <= maxY) {
        side = 'below';
        toolbarTop = belowTop;
      } else {
        toolbarTop = minY;
      }
    }

    el.dataset.side = side;
    el.style.left = `${left}px`;
    el.style.top = `${toolbarTop}px`;
    el.style.transform = 'translateX(-50%)';

    if (!panel) return;
    const panelWidth = panel.offsetWidth;
    const panelHeight = panel.offsetHeight;
    const roomAbove = toolbarTop - PANEL_GAP - panelHeight >= minY;
    const roomBelow = toolbarTop + height + PANEL_GAP + panelHeight <= maxY;
    const panelAbove = side === 'above' ? roomAbove || !roomBelow : !roomBelow && roomAbove;
    const panelLeft = Math.min(
      Math.max(left - panelWidth / 2, minX),
      Math.max(minX, maxX - panelWidth),
    );

    panel.dataset.side = panelAbove ? 'above' : 'below';
    panel.style.left = `${panelLeft - (left - width / 2)}px`;
    panel.style.top = panelAbove ? 'auto' : `calc(100% + ${PANEL_GAP}px)`;
    panel.style.bottom = panelAbove ? `calc(100% + ${PANEL_GAP}px)` : 'auto';
  }, [nodeId, scale, stageRef, toolbarRef]);

  const scheduleAnchorSync = useCallback(() => {
    if (frameRef.current != null) return;
    frameRef.current = requestAnimationFrame(applyAnchor);
  }, [applyAnchor]);

  useLayoutEffect(() => {
    void layoutKey;
    applyAnchor();

    const stage = stageRef.current;
    const node = stage && nodeId ? stage.findOne(`#${nodeId}`) : null;
    if (!node) return;

    const ns = `campaignToolbarAnchor_${nodeId}`;
    node.on(`transform.${ns} dragmove.${ns}`, scheduleAnchorSync);
    return () => {
      node.off(`.${ns}`);
    };
  }, [applyAnchor, layoutKey, nodeId, scheduleAnchorSync, stageRef]);

  useEffect(() => {
    const el = toolbarRef?.current;
    if (!el || !nodeId) return;

    const preview = el.dataset.previewFor
      ? document.querySelector(`[data-mockup-preview="${CSS.escape(el.dataset.previewFor)}"]`)
      : null;
    const scroller = preview?.closest('[data-adjust-scroller]');
    const observer = new MutationObserver(applyAnchor);
    observer.observe(el, { childList: true, subtree: true });
    scroller?.addEventListener('scroll', applyAnchor, { passive: true });
    window.addEventListener('resize', scheduleAnchorSync);
    return () => {
      observer.disconnect();
      scroller?.removeEventListener('scroll', applyAnchor);
      window.removeEventListener('resize', scheduleAnchorSync);
    };
  }, [applyAnchor, nodeId, scheduleAnchorSync, toolbarRef]);

  useEffect(
    () => () => {
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    },
    [],
  );
}
