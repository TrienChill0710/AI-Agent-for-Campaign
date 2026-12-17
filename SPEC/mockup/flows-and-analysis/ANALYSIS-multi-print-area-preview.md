# Design Analysis: Multi Print Area Preview & Test Artwork

**Figma:** [Preview → Test artwork (n mockups, each mockup has n print areas)](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=3353-48016&m=dev)
**Section:** Figma Frame — 7 screens (Screen 1, 2, 3, 3.1, 4, 5, 19)
**Ngày phân tích:** 2026-03-28
**Related:** PO-EC-04, DS-EC-10, Multi-Print Area Preview, Preview Test Artwork, Test with Artwork (Toolbar)

---

## 1. Tổng quan Flow

Figma section mô tả flow **"Preview → Test artwork"** cho mockup có **nhiều print areas** (VD: t-shirt có 2 PAs: front chest lớn + upper-right nhỏ).

### Screen Flow

| Screen | Frame ID | Mô tả |
|--------|----------|--------|
| **1** | Figma Frame | Preview mode — mockup hiển thị 2 print areas (front + upper-right). Single canvas view. Label: "Mockup #1". Link "Test artwork" ở right |
| **2** | Figma Frame | Test artwork mode — 2-panel layout. Left: mockup (label "Mockup #1- Print area #1"). Right: empty state "Add an image to preview how it behaves in print area" + CTA "Add image". Link "Done" ở right |  
| **3** | Figma Frame | OS File Picker mở trên canvas — user chọn artwork file |
| **4** | Figma Frame | Artwork đã upload — Left: mockup với artwork rendered trên PA. Right: artwork preview full-size. Label: "Mockup #1 | Print area #1" |
| **5** | Figma Frame | Hover state — Right panel: overlay dark + 2 action buttons: "Replace image" (pink) + "Edit artwork placement" (dark) |
| **3.1** | Figma Frame | Artwork applied cho PA nhỏ (upper-right) — mockup hiển thị artwork đã render lên PA nhỏ |
| **19** | Figma Frame | Editor view — Canvas editor với 2 Print Areas trong Layer panel. Floating toolbar visible. Properties panel có Alignment, Transform, Appearances, Artwork placement, Artwork fill |

---

## 2. Key Design Findings

### ✅ Per-PA Model (Confirm PO-EC-04: Option A)

Design **confirm Per-PA** (từng PA upload riêng):
- Label hiển thị **"Mockup #1 | Print area #1"** — phân biệt rõ PA nào đang test
- Mỗi PA có "Add image" riêng — không có "Apply to all"
- Flow: Test PA1 → Done → Test PA2 → Done (sequential per-PA)

### ✅ Multi-PA Preview Layout

- Screen 1 (Preview mode): **Single canvas** hiển thị cả 2 PAs trên mockup (front PA lớn + upper-right PA nhỏ)
- Preview card vẫn dùng **2-panel layout** (left=mockup, right=artwork) khi test artwork — giống Preview Test Artwork
- **Label format:** `Mockup #1 | Print area #1` — 2 phần: tên mockup + tên PA (piped separator `|`)

### ✅ Test Artwork Entry Points

Design cho thấy **2 entry points** vào Test artwork:
1. **Preview mode** — link "Test artwork" trên preview card (Screen 1) → mở 2-panel view
2. **Editor mode** — button "Test with artwork" trên floating toolbar (Screen 19, ref Test with Artwork (Toolbar)) → mở OS File Picker

### ✅ Navigation: "Done" Button

- Screen 2, 4 có link **"Done"** (text link, right-aligned, cùng row với label "Test artwork")
- Click Done → quay về Preview mode (Screen 1)
- **Behavior inferred:** Done lưu artwork cho PA hiện tại, quay về preview → user chọn PA khác để test tiếp (hoặc switch tab về Editor)

### ✅ PA Selection trong Preview

- Screen 1 (Preview): Mockup hiển thị tất cả PAs. có 2 PA trên mockup:
  - PA lớn (front, ~150×150) — "Your print area" label + icon
  - PA nhỏ (upper-right, ~75×75) — có artwork đã render (từ flow khác hoặc trước đó)
- **Click PA trên mockup → vào Test artwork cho PA đó** (inferred behavior)

### ✅ Reuse Components từ Preview Test Artwork

Design **reuse hoàn toàn** components đã có:
- `card/ preview` — 2-panel (left mockup, right artwork)
- `overlay-modal` — OS File Picker (nền hộp thoại chọn tệp)
- `overlay-canvas` — dark empty state + "Add image" CTA
- `selection-mockup-list` — carousel bottom (7 mockup thumbnails)
- `button-icon` — nav left/right arrows

### ✅ Editor View (Screen 19) — Multi PA Context

- Layer panel: 2 `Print Area` items trong layer tree (trên cùng = active, có border pink)
- Floating toolbar: **Test with artwork** | Skew | Perspective | Warp | Add mask | (actions)
- Properties panel: Alignment + Transform + Appearances + Artwork placement (9-grid) + Artwork fill (dropdown)
- Carousel bottom: 1 mockup thumbnail + "+" button (add new mockup)

---

## 3. Component Tree (from Figma metadata)

### Screen 2 — Test Artwork Empty State

```
screen (1440×1024)
├── top-nav/ screen
│   ├── left: top-nav-item-in-canvas (Mockup #1)
│   ├── Tab (Editor | Preview)
│   └── right: button (Save)
├── canvas-playground
│   ├── card/ preview (1099×594)
│   │   ├── canvas (left panel, 502×530)
│   │   │   ├── label: "Mockup #1 | Print area #1"
│   │   │   └── canvas-area: Mockup Image (500×500) + print-area (hidden)
│   │   ├── canvas (right panel, 502×530) 
│   │   │   ├── label: "Test artwork" + button (Done)
│   │   │   └── canvas-area: overlay-canvas (empty state + "Add image")
│   │   ├── button-icon (nav right arrow)
│   │   └── button-icon (nav left arrow)
│   └── selection-mockup-list (carousel, 520×64, 7 items)
```

### Key Differences from Preview Test Artwork (single PA)

| Aspect | Preview Test Artwork (1 PA) | PO-EC-04 (multi PA) |
|--------|---------------|---------------------|
| Left label | "Mockup #1" | "Mockup #1 **\| Print area #1**" |
| Right label | "Test artwork" | "Test artwork" (same) |
| PA indicators | 1 PA, hidden in preview | 2+ PAs, một PA khác có thể visible với artwork |
| Nav arrows | ← → (mockup carousel) | ← → (same) |
| Done link | Không có | **"Done"** (text link, right side) |

---

## 4. Design Gaps & PO Confirmations ✅

> [!NOTE]
> **Đã confirm & giải quyết:**
> 1. **PA navigation trong Test mode:**
>    - Nút "Done" luôn điều hướng user quay về [Preview Mode - Screen 1](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=3353-48017&m=dev) (Macro view - Single canvas). Tại đây user có cái nhìn tổng quan và có thể click chọn button "Test artwork" để tiếp tục test nếu muốn.
>    - Nút Previous/Next (← →):
>      - Không hiển thị nếu mockup chỉ có 1 print area.
>      - Disable nút Previous (←) khi đang ở Print Area đầu tiên (nếu có ≥ 2 PAs).
>      - Disable nút Next (→) khi đang ở Print Area cuối cùng.
> 2. **PA indicator trên mockup (Preview):** Phương án chưa có artwork là bình thường (Optional). Test with artwork không phải là bước bắt buộc trước khi save mockup. Nếu trống thì vẫn lưu bình thường.
> 3. **"Apply to all" option:** Đã confirm là **Per-PA only** (từng PA riêng biệt). Mọi thao tác apply đều độc lập.
> 4. **Quality check per PA:** Sử dụng dạng **Toast message** cho đồng bộ với các flow trước (thay vì inline warning/error). Áp dụng chung cho cả Preview Test Artwork, Multi-Print Area Preview, Test with Artwork (Toolbar).

---

## 5. Kết luận

Design **confirm Per-PA model** (PO-EC-04 Option A). Mỗi print area test artwork riêng biệt. Flow tái sử dụng components từ Preview Test Artwork với additions:
- Label bổ sung tên PA: `"Mockup #1 | Print area #1"`
- "Done" link để kết thúc test per PA
- Multi-PA visible trên cùng mockup — PA đã có artwork hiển thị rendered, PA chưa có hiển thị placeholder
