# Artwork Editor — Floating Toolbar

Last updated: 2026-07-22

Tài liệu này mô tả kiến trúc chung cho **mọi floating toolbar của artwork layer** (mesh-warp special text, image placeholder/dynamic, object/group). Mục tiêu: chỉ 1 wrapper + 1 hook để tất cả các toolbar có cùng behavior di chuyển, rotation-aware anchor, live drag follow và camera scaling.

## Khi nào đọc

- Thêm/sửa toolbar nổi cho artwork layer kind mới.
- Sửa vị trí toolbar khi drag/resize/rotate/zoom/pan.
- Sửa live-follow behavior trong drag.

## Shared primitives

### `FloatingToolbarShell` (`src/components/artwork/editor/FloatingToolbarShell.tsx`)

Wrapper chung cho mọi artwork floating toolbar. Tự lo:

- `createPortal(document.body)` + `position: fixed` — thoát khỏi clip của canvas wrapper.
- Apply camera: `left = cameraX + anchor.screenX * cameraZoom`, `top = cameraY + anchor.screenY * cameraZoom`.
- Center-top anchor: `translateX(-50%) translateY(-100%)`.
- Drag delta theo board-local pixel, nhân với camera zoom qua CSS:
  ```css
  transform: translate(calc(var(--drag-dx, 0px) * var(--camera-zoom, 1)), calc(var(--drag-dy, 0px) * var(--camera-zoom, 1))) translateX(-50%) translateY(-100%);
  ```
- `onPointerDown` stop propagation.

Props:
```ts
type FloatingToolbarShellProps = {
  anchor: { screenX: number; screenY: number };
  toolbarRef: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
  visible: boolean;
};
```

### `useFloatingToolbarAnchor` (`src/hooks/artwork/editor/useFloatingToolbarAnchor.ts`)

Tính anchor center-top rotation-aware cho 1 bounds board-local.

```ts
export function computeFloatingToolbarAnchor(
  bounds: { x; y; width; height; rotation },
  gap = TOOLBAR_GAP, // 24
): { screenX: number; screenY: number }
```

Công thức:
```ts
const theta = (rotation * Math.PI) / 180;
const absCos = Math.abs(Math.cos(theta));
const absSin = Math.abs(Math.sin(theta));
const cx = x + width / 2;
const cy = y + height / 2;
const halfRotatedHeight = (height * absCos + width * absSin) / 2;
return {
  screenX: cx,
  screenY: cy - halfRotatedHeight - gap,
};
```

## Drag-follow unified flow

Mọi layer kind (text, image, object) đều emit cùng 1 callback duy nhất trong drag:

```ts
onLayerDragMove(layerId, effectiveX, effectiveY)
```

`useArtworkLayerDrag.handleLayerDragMove` là hàm xử lý chung:

1. Tính `dx = effectiveX - origin.layerX`, `dy = effectiveY - origin.layerY` từ snapshot lưu trong `handleLayerDragStart`.
2. Set `--drag-dx/dy` lên **đúng toolbar ref** theo loại layer (`text` → mesh toolbar, `image` → placeholder+dynamic, `object` → object toolbar).
3. Imperatively dịch co-selected siblings bằng Konva group refs đã lưu trong snapshot (không query DOM mỗi frame).
4. Reset delta chung khi drag kết thúc.

Canvas item gọi:
- `onDragStart(layerId, isSelected)` — snapshot origin + cohort.
- `onLayerDragMove(layerId, effectiveX, effectiveY)` — mỗi drag tick.
- `onDragCommit(layerId)` — commit store.

## Thêm toolbar cho layer kind mới

1. Tạo inner content component (nút/bảng điều khiển), render bên trong `ToolbarSurface`.
2. Trong chrome/parent component, tính anchor:
   ```ts
   const anchor = useFloatingToolbarAnchor({
     x: bounds.x,
     y: bounds.y,
     width: bounds.width,
     height: bounds.height,
     rotation: layer.rotation ?? 0,
   });
   ```
3. Render `FloatingToolbarShell` với `anchor`, `toolbarRef`, `visible`.
4. Cung cấp `toolbarRef` cho `useArtworkLayerDrag` (hoặc dùng 1 trong các ref đã có) để nhận live drag delta.
5. Trong canvas item drag:
   - Gọi `onDragStart(id, isSelected)` ở drag start.
   - Gọi `onLayerDragMove(id, effectiveX, effectiveY)` mỗi tick.
   - Truyền `layerKind` vào `handleLayerDragStart(..., kind)` từ stage nếu muốn delta chỉ ảnh hưởng đúng toolbar.

## Files chính

| Chức năng | File |
| --- | --- |
| Shared shell | `src/components/artwork/editor/FloatingToolbarShell.tsx` |
| Anchor computation | `src/hooks/artwork/editor/useFloatingToolbarAnchor.ts` |
| Unified drag handler | `src/hooks/artwork/editor/useArtworkLayerDrag.ts` |
| Mesh warp toolbar | `src/components/artwork/editor/ArtworkMeshWarpToolbar.tsx` |
| Image toolbars | `src/components/artwork/editor/ImageLayerToolbarRenderer.tsx` |
| Object toolbar | `src/components/artwork/editor/ObjectPanel/CreateObjectToolbar.tsx` |
| Toolbar surface | `src/components/artwork/editor/ToolbarSurface.tsx` |
| Stage wiring | `src/components/artwork/editor/canvas/ArtworkCanvasStage.tsx` |

## Invariants

- Không hardcode `--drag-dx/dy: 0px` trong `style` prop của shell — sẽ ghi đè delta đang chạy.
- Luôn nhân drag delta với camera zoom (shell dùng `calc(... * var(--camera-zoom))`).
- Mỗi toolbar kind dùng ref riêng; delta chỉ set vào đúng ref của kind đang drag để tránh kéo toolbar cũ khi select nhanh.
- Mesh-warp toolbar visibility còn phụ thuộc `optimisticSelectedLayerId` để ẩn ngay khi drag một layer khác, thay vì chờ store commit.
