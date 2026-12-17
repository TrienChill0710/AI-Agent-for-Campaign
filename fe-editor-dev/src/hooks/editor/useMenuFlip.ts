import { useLayoutEffect, useRef, useState } from 'react';

const VIEWPORT_EDGE_MARGIN = 8;
/** Ước lượng "chiều cao anchor + 2 khoảng cách" để suy vị trí hướng đối diện
 *  từ rect hiện tại (chỉ ước lượng nên lệch vài px — không ảnh hưởng độ ổn định). */
const ANCHOR_OVERHEAD = 56;

/**
 * Flip menu dropdown khi bị che viewport — đo menu thật khi mở (useLayoutEffect
 * nên quyết định xong TRƯỚC paint, không nháy frame chưa lật) và đo LẠI mỗi
 * frame khi menu đang mở: pan/zoom canvas dịch toolbar bằng transform
 * imperative (không có DOM event), scroll/resize cũng thay đổi vị trí — poll
 * rAF bắt được mọi nguồn, nên flip cập nhật realtime.
 *
 * Quyết định theo "bên nào đủ chỗ đặt CẢ menu": tràn đáy → lật lên chỉ khi
 * hướng trên đủ chỗ; tràn đỉnh → thả xuống chỉ khi hướng dưới đủ chỗ. Vùng mà
 * cả 2 hướng đều không đủ chỗ (menu cao ≥ nửa viewport) sẽ ĐỨNG YÊN hướng hiện
 * tại — thay vì cặp ngưỡng đối xứng (lật khi tràn + thả khi hết tràn) gây
 * nhảy lên xuống liên tục trong vùng đó.
 *
 * Tràn đáy → flipVertical (trỏ lên), tràn phải → flipHorizontal (trỏ trái).
 * Context menu đảo quanh con trỏ cần kích thước menu nên hook trả luôn rect đo
 * được (0 khi chưa đo).
 */
export function useMenuFlip(open: boolean) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [rect, setRect] = useState({ width: 0, height: 0 });
  const [flipVertical, setFlipVertical] = useState(false);
  const [flipHorizontal, setFlipHorizontal] = useState(false);

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!open || !el) return;

    const measure = () => {
      const r = el.getBoundingClientRect();
      setRect((prev) =>
        prev.width === r.width && prev.height === r.height
          ? prev
          : { width: r.width, height: r.height },
      );
      const M = VIEWPORT_EDGE_MARGIN;
      const vpW = window.innerWidth;
      const vpH = window.innerHeight;

      // Đang trỏ xuống: lật lên chỉ khi tràn đáy VÀ hướng trên đủ chỗ cho cả menu.
      // Đang trỏ lên: thả xuống chỉ khi tràn đỉnh VÀ hướng dưới đủ chỗ; cả 2 đều
      // không đủ chỗ → giữ nguyên hướng (hết nhảy lên xuống).
      setFlipVertical((prev) => {
        if (!prev) {
          if (r.bottom <= vpH - M) return false;
          return r.top - ANCHOR_OVERHEAD - r.height >= M;
        }
        if (r.top >= M) return true;
        const belowTop = r.bottom + ANCHOR_OVERHEAD;
        return belowTop + r.height > vpH - M;
      });

      setFlipHorizontal((prev) => {
        if (!prev) {
          if (r.right <= vpW - M) return false;
          return r.left - ANCHOR_OVERHEAD - r.width >= M;
        }
        if (r.left >= M) return true;
        const rightwardLeft = r.right + ANCHOR_OVERHEAD;
        return rightwardLeft + r.width > vpW - M;
      });
    };

    measure();

    // rAF-poll trong lúc mở — bắt cả pan/zoom (transform imperative, không event)
    // lẫn scroll/resize; setState có bail-out so sánh nên không re-render dư.
    let rafId = 0;
    const tick = () => {
      measure();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
  }, [open]);

  return { menuRef, rect, flipVertical, flipHorizontal };
}
