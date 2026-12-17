# Lazy-load Heavy Route Rules

Last updated: 2026-06-26

Moi muc dang **DO** / **DON'T** / **WHY**. Quy uoc tach chunk cho cac route mount cay client nang (Konva/Pixi/Mapbox/Leaflet). Muc tieu: route shell nhe, dev compile nhanh, khong day thu vien canvas vao First Load JS cua route khong can.

## Apply when

- Tao route moi mount mot editor/canvas nang (so huu `<Stage>` cua `react-konva`, Pixi `Application`, Mapbox/Leaflet map...).
- Mot view import tinh ca cay canvas khien `next build` bao route do First Load JS lon.
- User bao "vao route lan dau lau" / "doi router lau" o dev (xem them `rules/perf-profiling.md` de do truoc khi sua).

## 1. Tach o dung RANH GIOI: page -> client loader -> view

- **DO** tao mot client component `XxxEditorLoader.tsx` canh view, dung `next/dynamic`:
  ```tsx
  'use client';
  import dynamic from 'next/dynamic';
  import FullscreenLoader from '@/components/common/FullscreenLoader';

  const XxxEditorLoader = dynamic(() => import('./XxxView'), {
    ssr: false,
    loading: () => <FullscreenLoader label='Loading editor...' />,
  });
  export default XxxEditorLoader;
  ```
  Server page chi render `<XxxEditorLoader {...props} />` (van truyen props/`params` binh thuong).
- **DON'T** dat `dynamic(..., { ssr: false })` thang trong Server Component (page). App Router KHONG cho phep -> build loi.
- **DON'T** import thang view nang vao page (`import XxxView from ...`) roi render -> cay canvas vao luon First Load JS cua route.
- **WHY:** ranh gioi client tach cay nang thanh chunk on-demand; page van la Server Component giu duoc `metadata`/`params`. Vi du: `src/views/artwork/ArtworkEditorLoader.tsx`, `src/views/mockup/MockupEditorLoader.tsx`.

## 2. `ssr: false` la BAT BUOC cho canvas

- **DO** luon dat `ssr: false` cho cac view chua Konva/Pixi/Mapbox/Leaflet/WebGL.
- **DON'T** de mac dinh (SSR) roi moi xu ly sau.
- **WHY:** cac lib nay can `window`/WebGL luc import/init. SSR se vo build voi `window is not defined`. Chung cung khong can SEO (trang editor) nen mat SSR la vo hai.

## 3. Tach o DIEM VAO, khong tach tung node con

- **DO** dat ranh gioi `dynamic` o component cao nhat cua cay canvas (cha so huu `<Stage>`/`Application`), hoac o ca view (page-level).
- **DON'T** boc `dynamic` quanh tung `<Rect>`/`<Group>`/node le -> nhieu chunk vun, co the cham hon va vo type.
- **WHY:** muc tieu la mot ranh gioi sach giua "vo route" va "cay nang". Hai do granularity hop le, dung dong thoi:
  - view-level (page): `ArtworkEditorLoader` / `MockupEditorLoader`.
  - canvas-level (trong view): `src/components/mockup/editor/canvas/KonvaCanvasLoader.tsx` chi lazy rieng `<Stage>` con UI editor tai cung route.

## 4. Loading fallback: dung `FullscreenLoader`, dung tu che markup

- **DO** dung `@/components/common/FullscreenLoader` (prop `label`) lam `loading` fallback cap route.
- **DON'T** copy lai khoi spinner `animate-spin` inline (truoc day bi lap o 7 trang demo + 2 loader).
- **WHY:** mot cho duy nhat -> dong nhat va de doi style. Ngoai le: overlay TREN canvas (vi tri `absolute`, co/an theo state) dung `CanvasLoadingOverlay.tsx`, khong phai `FullscreenLoader`.

## 5. Verify bang so

- **DO** chay `pnpm build` (hoac `build:fast`), kiem tra:
  1. Route do `First Load JS` giam (page-specific size ve gan 0 / vai kB).
  2. Khong co loi `window is not defined` luc build.
- **DON'T** ket luan "da lazy" chi vi them `dynamic` — phai thay so giam trong bang route.
- **WHY:** vi du do duoc o repo: `/mockup/editor` 596 kB -> 296 kB (page-specific 254 kB -> ~1.9 kB) sau khi lazy ca `EditorView`; `/artwork/editor` ve 296 kB. So la bang chung chunk da tach that.
