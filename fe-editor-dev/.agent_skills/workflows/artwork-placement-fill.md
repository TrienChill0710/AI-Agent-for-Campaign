# Artwork Placement & Fill Mode — Konva Canvas

Last updated: 2026-06-30

## Tổng quan
Tính năng cho phép artwork (design image) bên trong print area được đặt vị trí (9-grid) và scale (fill/fit) theo cấu hình user chọn trên PropertiesPanel.

## Data Model

### PrintAreaData (`@makeit-pod/core/mockup/model/mockup.ts`)
```ts
{
  designImage?: string;          // URL ảnh artwork
  artworkPlacement: ArtworkPlacement; // 9-grid anchor position
  artworkFillMode: ArtworkFillMode;   // 'fill' | 'fit'
}
```

### Types (`@makeit-pod/core/mockup/model/mockup.ts`)
```ts
type ArtworkPlacement =
  | 'top-left' | 'top-center' | 'top-right'
  | 'center-left' | 'center' | 'center-right'
  | 'bottom-left' | 'bottom-center' | 'bottom-right';

type ArtworkFillMode = 'fill' | 'fit';
```

## Data Flow

```
ArtworkPlacementSection (UI)
  → PropertiesPanel.handlePositionChange / handleFillModeChange
    → setAllPrintAreas() (ghi trực tiếp vào allPrintAreas, KHÔNG qua useKonvaPropertySync)
      → PrintAreaNode re-render (React reconcile, data.artworkPlacement / data.artworkFillMode)
```

**Lưu ý:** Artwork placement/fill KHÔNG đi qua `useKonvaPropertySync` — chúng ghi thẳng vào `allPrintAreas` store, và `PrintAreaNode` nhận data mới qua React props.

## Canvas Rendering — `computeArtworkRect()`

**File:** `@makeit-pod/core/shared/geometry/fit.ts` (dùng trong `src/components/mockup/editor/nodes/PrintAreaNode.tsx`)

Helper function tính vị trí và kích thước artwork trong print area:

### Fill Mode Logic
- **Fill (cover):** Scale artwork để phủ kín print area, crop phần thừa
  - `imgRatio > areaRatio` → match height, width overflow → crop trái/phải
  - `imgRatio <= areaRatio` → match width, height overflow → crop trên/dưới
- **Fit (contain):** Scale artwork vừa vặn bên trong, giữ aspect ratio, có thể có khoảng trống
  - `imgRatio > areaRatio` → match width, height nhỏ hơn → khoảng trống trên/dưới
  - `imgRatio <= areaRatio` → match height, width nhỏ hơn → khoảng trống trái/phải

### 9-Grid Anchor Logic
```
X axis: 'left' → x=0 | 'right' → x=areaW-drawW | center → x=(areaW-drawW)/2
Y axis: 'top' → y=0 | 'bottom' → y=areaH-drawH | center → y=(areaH-drawH)/2
```

### Áp dụng tại 2 nơi
1. **JSX render** — initial mount + React reconcile khi data thay đổi
2. **`syncContent()`** — imperative sync trong `onTransform`/`onDragMove` (đọc `naturalWidth`/`naturalHeight` từ HTMLImageElement)

## UI Components

### ArtworkPlacementSection (`src/components/mockup/editor/panels/ArtworkPlacementSection.tsx`)
- **9-grid** — 3x3 button grid, active position hiển thị icon Menu, inactive hiển thị dot
- **Artwork fill dropdown** — Select với 2 options: Fill, Fit
- Props: `position`, `fillMode`, `onPositionChange`, `onFillModeChange`

### PropertiesPanel integration (`src/components/mockup/editor/panels/PropertiesPanel.tsx`)
- `handlePositionChange` → `setAllPrintAreas(prev => prev.map(pa => ({...pa, artworkPlacement: position})))`
- `handleFillModeChange` → `setAllPrintAreas(prev => prev.map(pa => ({...pa, artworkFillMode: mode})))`

## Tương tác với features khác

- **Blending mode** — `globalCompositeOperation` trên content Group, ảnh hưởng cả artwork bên trong
- **Opacity** — trên print area, áp dụng cho cả artwork (parent-child)
- **Transform (resize/rotate/flip)** — `syncContent()` recalculate artwork rect mỗi transform tick
- **Flip** — content Group preserve flip sign, artwork rect tính trên kích thước absolute

## Edge Cases
- `naturalWidth/naturalHeight = 0` (ảnh chưa load) → fallback stretch full `areaW x areaH`
- Polygon print area — chưa có artwork placement (chỉ rectangle branch render artwork)
- Multi-select — `MultiSelectPropertiesPanel` chưa expose artwork placement UI
