# Edge Case Analysis: Add Mask

**Sprint:** SPRINT-01
**Feature:** Add Mask — Shape, Image, PSD, Release Mask
**Date:** 2026-03-20
**Features Covered:** Add Mask (Shape), Add Mask (Image), Add Mask (PSD), Release Mask

---

## Category A: Data Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| A1 | Mask image upload — same validation as mockup upload? | User upload ảnh làm mask (Add Mask (Image)) — format/size limits? | Cùng validation rules: PNG/JPG, max 5MB. Toast error nếu invalid. **Khác biệt:** mask image được dùng làm clipping shape, không phải base image | Confusion | Occasional | Important |
| A2 | PSD file parsing — layer support | Upload PSD với multiple layers (Add Mask (PSD)) | System parse PSD → extract **mask shape từ layer đầu tiên** hoặc merged layers. Complex PSD (100+ layers) → parse delay. Loading indicator cần thiết | Parsing fail | Occasional | **Critical** |
| A3 | PSD file — unsupported version/features | PSD file sử dụng Smart Objects, Adjustment Layers, 3D | Toast error: *"Unsupported PSD features. Please export as flat image."* Hoặc: extract applicable layers, ignore unsupported | Cannot use mask | Rare | Important |
| A4 | Mask shape coordinates khi print area di chuyển/resize | User add mask → di chuyển print area → mask có di chuyển theo? | Mask là **child node** của print area. Di chuyển print area → mask di chuyển theo. Resize print area → mask **cần user re-adjust** (mask giữ kích thước gốc, không auto-scale) | Mask misaligned | Frequent | **Critical** |

## Category B: State Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| B1 | Release mask khi có artwork rendered | Print area có mask + artwork → release mask | Mask removed. Artwork **vẫn hiển thị** nhưng không bị clip nữa → artwork hiển thị trong full print area rectangle (không có mask shape) | Unexpected visual | Frequent | Important |
| B2 | Add mask → Transform conflict | Print area có Skew applied → Add mask | Mask clipping áp dụng **trước** transform. Render order: Mask clip → Skew transform. Visual: print area bị clip theo mask shape rồi mới bị skew | Unexpected visual | Occasional | Important |
| B3 | Replace mask trên cùng 1 print area | User đã có mask (shape/image/PSD), click "Add mask" → chọn mask mới | ✅ **Đã confirm: 1 print area = 1 mask = 1 mask group.** Add mask mới → **auto-release mask cũ, apply mask mới**. Không merge, không tạo song song. Mask cũ bị release khi user Apply mask mới (không phải khi mở panel) | N/A | Occasional | ✅ Resolved |
| B4 | Undo sau release mask | User release mask → ⌘Z | Undo restores mask: mask group recreated, Eclipse layer restored, child layers re-associated. Canvas re-applies clipping | Complex undo | Occasional | Important |

## Category C: UI Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| C1 | Mask shape selection UI — small print area | Print area có kích thước rất nhỏ → add mask ellipse | Ellipse mask thu nhỏ theo khung; người dùng có thể zoom gần vào vùng in để chọn và thao tác chính xác các điểm điều khiển. | Bad UX | Occasional | Important |
| C2 | Layer panel — mask group collapsed/expanded rendering | Mask group với 5+ child layers | Expanded: các lớp con thụt lề theo cấp cây, hiển thị đường nối phân cấp rõ ràng. Hỗ trợ cuộn mượt khi group có nhiều lớp con (20+ lớp). | Performance | Rare | Nice-to-have |

## Category D: Business Logic Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| D1 | Auto-release khi last layer dragged out | Mask group có 2 children (layer A + Eclipse). User drag layer A ra ngoài group | Group chỉ còn Eclipse → **auto-dissolve**: Eclipse bị xóa, group biến mất. Layer A independent. Canvas remove clipping | Auto-release unexpected | Frequent | **Critical** |
| D2 | Mask + Blending mode interaction | Print area có mask + blending mode (Multiply) | Blending mode áp dụng lên **toàn bộ print area** (sau mask clip). Kết quả: masked shape × blending mode. Visual có thể không intuitive | Confusion | Occasional | Important |
| D3 | Copy print area có mask | User copy (⌘C) print area có mask → paste (⌘V) | Paste tạo print area mới **kèm mask** (full clone: mask shape + layers). Vị trí bản sao dịch chuyển nhẹ so với bản gốc. Layer panel hiển thị new mask group | Mask not copied | Occasional | Important |

## Category E: Error Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| E1 | Mask image upload fail | Network error khi upload ảnh làm mask | Toast error: *"Failed to upload mask image."* Mask chưa được tạo. User retry | Cannot add mask | Occasional | Important |
| E2 | PSD parsing timeout | PSD file quá lớn (>50MB) hoặc complex | Loading indicator → timeout 30s → Toast error: *"PSD processing failed. File may be too large."* Suggest: export flat image | Bad UX | Rare | Important |

---

## Priority Matrix

| Priority | Count | Edge Cases |
|----------|-------|------------|
| **Critical** | 4 | A2, A4, B3, D1 |
| **Important** | 10 | A1, A3, B1, B2, B4, C1, D2, D3, E1, E2 |
| **Nice-to-have** | 1 | C2 |

## Integration Actions

| Action | Edge Cases | Target |
|--------|-----------|--------|
| **Added as AC** | A4 → Add Mask (Shape)/024 (mask moves with print area), D1 → Release Mask (auto-release when last layer dragged out) | 3 stories updated |
| **Resolved by PO** | B3 → **1 print area = 1 mask = 1 mask group. Replace, không merge.** | ✅ Confirmed |
| **Flagged for Techlead** | A2 (PSD parsing strategy, supported features), B2 (mask + transform render order) | Architecture decisions |
| **Deferred** | C2 | Backlog |
