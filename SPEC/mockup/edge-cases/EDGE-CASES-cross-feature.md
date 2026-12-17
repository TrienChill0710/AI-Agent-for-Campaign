# Edge Case Analysis: Cross-Feature Dependencies

**Sprint:** SPRINT-01
**Feature:** Cross-Feature Dependencies — Shared Resources & Race Conditions
**Date:** 2026-03-20
**Features Covered:** All Mockup Features

---

## Category A: Data Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| A1 | Mockup data inconsistency sau save partial | User save mockup khi 1 trong nhiều API calls fail (VD: print area saved, nhưng transform data fail) | System rollback toàn bộ batch — hoặc atomic save all-or-nothing. Toast error: *"Save failed. Please try again."* Data local giữ nguyên | Data loss — mockup state không khớp giữa client/server | Occasional | **Critical** |
| A2 | Upload image concurrent write conflict | 2 tabs cùng upload ảnh lên persistent library (Upload Mockup Image) đồng thời | Cả 2 upload thành công. Library merge — không mất file. Thứ tự hiển thị theo upload timestamp | Bad UX — mất ảnh | Rare | Important |
| A3 | Mockup title duplicate qua Save + Rename flows | User save mockup (Save Mockup & Leave Page Confirmation) rồi Rename trong list (Rename Mockup from List) — cùng title với mockup khác | Cho phép — title không unique (đã confirm ở Rename Mockup from List/016). Không cần validation | None — by design | Frequent | Nice-to-have |
| A4 | Print area data khi switch mockup variant | User edit print area (Configure Print Area) rồi switch variant qua carousel (Multi-Mockup Carousel) rồi quay lại | Print area config của mỗi variant lưu **độc lập**. Quay lại variant cũ → data khôi phục đầy đủ (position, size, transform, appearances) | Data loss | Occasional | **Critical** |
| A5 | Transform data liên quan tới Undo/Redo khi switch tool | User Skew → Done → Perspective (conflict: Apply) → Undo global | Undo sau khi Done ở Perspective: **Perspective removed**, Skew **không tự restore** (REPLACE policy — đã xóa Skew data khi Apply). Undo chỉ rollback Transform screen changes, không rollback conflict replacement | Bad UX — user mất Skew data | Occasional | **Critical** |

## Category B: State Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| B1 | Session expired trong Transform screen (Skew/Perspective/Warp) | User ở Skew screen đang chỉnh slider → session hết hạn | Hiển thị session expired popup. Pending changes **mất** — Transform screen không có auto-save. User phải login lại → mở lại Canvas Editor → vào lại tool | Data loss | Rare | Important |
| B2 | Concurrent editing cùng mockup (2 tabs) | User mở cùng 1 mockup ở 2 tabs browser → edit print area ở tab 1, Save ở tab 2 | Tab sau cùng Save sẽ **overwrite** tab trước. Không có real-time sync giữa tabs. Đề xuất: **Last-write-wins** + warning khi detect stale data | Data loss | Occasional | **Critical** |
| B3 | Undo/Redo stack conflict giữa Canvas Editor và Transform screens | User Undo ở Canvas Editor sau khi Done từ Transform screen | Undo stack ở Canvas Editor = **global history**. Done từ Transform flush 1 action vào global stack. ⌘Z ở editor → rollback toàn bộ transform change (1 action, không từng step). Canvas cập nhật | Bad UX | Frequent | **Critical** |
| B4 | Navigation state khi browser refresh | User ở Skew screen → F5 refresh browser | Mất Skew session state. Navigate về Canvas Editor hoặc Mockup List (tùy routing). Transform pending changes mất | Data loss | Occasional | Important |
| B5 | Layer panel state sau Transform Done | User ở Canvas Editor, select Print Area → mở Skew → Done → quay lại Canvas Editor | Layer panel giữ nguyên selection (Print Area vẫn selected). Properties panel cập nhật transform values mới. Toolbar vẫn hiển thị | Bad UX — selection reset | Frequent | Important |
| B6 | Add Mask → Transform tool conflict | User add mask (Add Mask (Shape/Image/PSD)) → mở Skew trên print area bên trong mask | Transform tools (Skew/Perspective/Warp) apply lên **Print Area**, không phải mask group. Mask clipping vẫn hoạt động — print area transform **bên trong** mask boundary | Bad UX — unexpected clipping | Occasional | Important |

## Category C: UI Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| C1 | Toast notification stacking | Upload fail (toast) + Save fail (toast) + Out of view (toast) gần đồng thời | Toast notifications xếp **stack vertical** (bottom-right, mới ở trên). Max 3 visible. Cũ nhất auto-dismiss trước. Không chồng đè nhau | Bad UX — toast bị che | Occasional | Important |
| C2 | Properties panel sync khi chuyển tool | User ở Canvas Editor → select print area → mở Properties → vào Skew → Done → quay lại | Properties panel refresh data từ API/state mới. Transform values (W, H, Rotation) giữ nguyên — Skew **không thay đổi** W/H. Appearances (Opacity, Blending) không bị ảnh hưởng bởi Transform | Bad UX — stale data | Frequent | Important |
| C3 | Context Menu vị trí overflow | Right-click layer panel gần bottom edge hoặc right edge screen | Context Menu (Layer Context Menu) adjusts position: **flip up** nếu gần bottom, **flip left** nếu gần right. Menu luôn visible trong viewport | Bad UX — menu bị cắt | Occasional | Important |
| C4 | Bottom float toolbar overlap với Bottom mockup carousel | Cả 2 hiển thị cùng lúc ở bottom canvas | Bottom float bar (z-index cao hơn) hiển thị trên carousel. Carousel không bị che — float bar positioned center, carousel positioned edge. Nếu overlap → carousel scroll để tránh float bar | Bad UX — UI overlap | Frequent | **Critical** |
| C5 | Left sidebar collapsed + Layer panel actions | User thu gọn sidebar (chỉ hiện icon) → click Layer icon | Sidebar tự mở rộng kèm Layer panel đầy đủ khi nhấn vào icon Layer, và không tự đóng trong lúc đang thực hiện thao tác (đổi tên, kéo thả...). | Bad UX | Occasional | Important |

## Category D: Business Logic Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| D1 | Tải ảnh Mockup và tải Artwork thử nghiệm diễn ra liên tiếp | User vừa upload 200 ảnh mockup xong lập tức upload ảnh artwork thử nghiệm | Hệ thống tách biệt hàng đợi và giới hạn tải giữa luồng upload ảnh Mockup và luồng upload Artwork để không làm nghẽn thao tác thử nghiệm. | Service degradation | Rare | Important |
| D2 | Canvas engine shared state — Print Area + Artwork + Mask render order | Print area có artwork (Preview Test Artwork) + mask (Add Mask (Shape)) + transform (Skew Tool) | Render pipeline order: **Base mockup → Mask clip → Print area (with transform) → Artwork composite → Blending mode**. Dev cần xác nhận render stack chính xác | Visual glitch | Occasional | **Critical** |
| D3 | Save button state dependency chain | Layer delete (Layer Panel Management) → chỉ còn Background → print area count = 0 → Save disabled (Save Mockup & Leave Page Confirmation) | Save disabled check: `printAreas.count >= 1` (cho single mockup) HOẶC `anyMockupHasPrintArea` (cho multi mockup). Layer delete cần trigger re-evaluation Save state | Cannot save — broken flow | Occasional | **Critical** |
| D4 | Keyboard shortcuts conflict giữa features | ⌘Z ở Canvas Editor (global undo) vs. ⌘Z ở Skew screen (skew undo) | Undo/Redo stack **scoped by screen**: Canvas Editor = global stack, Skew/Perspective/Warp = local stack. Khi Done → local stack merge 1 action vào global. Phím tắt cùng ⌘Z nhưng target stack khác | Unexpected undo behavior | Frequent | **Critical** |
| D5 | Feature flag combinations — Module access | Mockup module disabled via feature flag + user navigates via URL | Redirect về dashboard hoặc 403 page. Không show partial UI | Security | Rare | Important |
| D6 | Multi print area + Transform tool scope | 2+ print areas, user select 1 → Skew: chỉ PA đó hay tất cả? | Transform (Skew/Perspective/Warp) apply cho **1 print area đang selected**. Không support multi-select transform. Nếu user select nhiều PAs → toolbar transform buttons **disabled** | Confusion | Occasional | Important |

## Category E: Error Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| E1 | Network disconnect giữa chừng Transform Done | User click Done ở Skew → API call fail do network | Toast error: *"Failed to apply skew. Please try again."* User ở lại Skew screen. Data local giữ nguyên. Retry button hoặc user click Done lại | Data loss nếu không retry | Occasional | **Critical** |
| E2 | Image upload fail — partial batch ở Upload Mockup Image + artwork render fail ở Preview Test Artwork | Upload 10 images (3 fail), rồi test artwork (render fail) | Upload Mockup Image: Upload Summary popup "7 success, 3 failed". Preview Test Artwork: Toast error *"Failed to render artwork."* **2 hệ thống error riêng biệt**, không mix notification type | Confusion | Rare | Important |
| E3 | Double-click Save button | User click Save nhanh 2 lần | Debounce Save click — **disable button** ngay sau click đầu. Prevent duplicate API calls. Chỉ 1 save request gửi lên server | Duplicate mockup data | Frequent | **Critical** |
| E4 | API timeout khi load Mockup List sau Save | Save thành công nhưng Mockup List API timeout khi redirect | Save đã persist — mockup tồn tại trên server. Retry load Mockup List. Hiển thị loading state. Toast error nếu list fail | User nghĩ save fail | Rare | Important |
| E5 | Transform API version conflict | User apply Skew, server update API version, user apply Perspective (conflict check fail do API change) | Conflict check service cần backward-compatible. Nếu API error → Toast warning + block navigation (safe default: giữ nguyên Canvas Editor) | Data loss | Rare | Nice-to-have |

---

## Cross-Story Dependency Conflicts

### Shared Resource: Canvas Rendering Engine

| Stories Affected | Race Condition | Coordination Approach |
|-----------------|----------------|----------------------|
| Add Print Area, Configure Print Area, Multi-Mockup Carousel, Preview Test Artwork, Left Sidebar Navigation, Layer Selection & Properties, Test with Artwork (Toolbar) | Resize print area (Configure Print Area) đồng thời render artwork (Preview Test Artwork) | Canvas dùng **single render loop** (requestAnimationFrame). Mọi state changes queue vào render loop. Không parallel render |
| Configure Print Area + Transform Tools (Skew/Perspective/Warp) | Properties panel sync sau Transform Done | Transform Done → update state → trigger canvas re-render + Properties panel re-read state |

### Shared Resource: Upload API

| Stories Affected | Race Condition | Coordination Approach |
|-----------------|----------------|----------------------|
| Upload Mockup Image, Confirm & Open Editor | Concurrent upload mockup images (Upload Mockup Image) + confirm selection (Confirm & Open Editor) | Upload Mockup Image upload → complete → Confirm & Open Editor reads uploaded images. Sequential dependency — không concurrent |
| Preview Test Artwork, Replace & Edit Artwork Placement, Test with Artwork (Toolbar) | Artwork upload từ Preview (Preview Test Artwork) vs. Editor toolbar (Test with Artwork (Toolbar)) | Cùng API, cùng artwork slot trên print area. **Last-upload-wins** — artwork mới replace artwork cũ. Không confirm popup |

### Shared Resource: Undo/Redo Stack

| Stories Affected | Race Condition | Coordination Approach |
|-----------------|----------------|----------------------|
| Add Print Area, Configure Print Area, Layer Panel Management, Transform Tools (Skew/Perspective/Warp) | Transform Undo (local) vs. Canvas Undo (global) | **Scoped stacks**: Canvas Editor = global. Transform screens = local (flush to global on Done). Keyboard shortcut ⌘Z targets current scope |

### Shared Resource: Context Menu / Action Menu Component

| Stories Affected | Race Condition | Coordination Approach |
|-----------------|----------------|----------------------|
| Configure Print Area (Toolbar More ⋮), Layer Panel Management (Layer ⋮), Layer Context Menu (Right-click) | 3 entry points → cùng 1 menu content | Cùng 1 component, 3 trigger methods. **Chỉ 1 menu instance mở tại 1 thời điểm** — mở menu mới → đóng menu cũ |

### Shared Resource: Toast Notification

| Stories Affected | Race Condition | Coordination Approach |
|-----------------|----------------|----------------------|
| Upload Mockup Image, Add Print Area, Preview Test Artwork, Save Mockup & Leave Page Confirmation, Skew Tool, Perspective Tool, Warp Tool | Multiple toast errors/warnings đồng thời | Toast queue stack vertical (max 3 visible). FIFO dismiss. Duration: 3s auto-dismiss (error) hoặc manual dismiss (⨉ button) |

### Shared Resource: Properties Panel (Right Panel)

| Stories Affected | Race Condition | Coordination Approach |
|-----------------|----------------|----------------------|
| Configure Print Area, Layer Selection & Properties, Test with Artwork (Toolbar) | Layer selection change → Properties panel update + Canvas selection highlight | **Single source of truth**: selection state drives both canvas highlight và properties panel. Change selection → atomic update cả 2 |

---

## Priority Matrix

| Priority | Count | Edge Cases |
|----------|-------|------------|
| **Critical** | 10 | A1, A4, A5, B2, B3, C4, D2, D3, D4, E1, E3 |
| **Important** | 13 | A2, B1, B4, B5, B6, C1, C2, C3, C5, D1, D5, D6, E2, E4 |
| **Nice-to-have** | 2 | A3, E5 |

## Integration Actions

| Action | Edge Cases | Target |
|--------|-----------|--------|
| **Added as AC** | A1 → Save Mockup & Leave Page Confirmation (atomic save), A4 → Multi-Mockup Carousel (variant data isolation), B3 → Add Print Area (undo scope), C4 → Add Print Area (toolbar z-index), D3 → Layer Panel Management+Save Mockup & Leave Page Confirmation (save state chain), D4 → Transform Tools (Skew/Perspective/Warp) (scoped undo), E3 → Save Mockup & Leave Page Confirmation (debounce save) | 7 stories updated |
| **Flagged for PO** | B2 (concurrent editing policy — last-write-wins or lock?) | PO decision needed |
| **Flagged for Techlead** | D2 (render pipeline order), A5 (undo after conflict replace), All Cross-Story Dependency tables | Architecture decisions |
| **Deferred** | A3, E5 | Backlog — low priority |
