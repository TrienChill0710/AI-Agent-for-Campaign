# Edge Case Analysis: Create New Mockup

**Sprint:** SPRINT-01
**Feature:** Create New Mockup (Onboarding → Select → Upload → Template → Confirm → Cancel)
**Date:** 2026-03-20
**Features Covered:** Welcome Onboarding, Mockup List, Upload Mockup Image, Select Mockup Template, Confirm & Open Editor, Cancel Mockup Creation

---

## Category A: Data Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| A1 | Persistent library image bị xóa trên server | Admin xóa ảnh user đã upload → user mở lại modal | Card hiển thị **broken image placeholder** (fallback icon). User có thể xóa card hoặc re-upload. Không crash grid | Bad UX — ghost images | Rare | Important |
| A2 | Template library API trả về image URL expired (CDN) | CDN token hết hạn, thumbnail không load | Hiện placeholder image + retry load. Nếu vẫn fail → hiện icon broken image. User vẫn có thể select (image load khi server refresh) | Bad UX — blank cards | Rare | Important |
| A3 | User upload ảnh trùng tên file | Upload 2 file cùng tên "product.jpg" | System lưu cả 2 — tạo unique ID nội bộ. Hiển thị 2 cards cùng tên. Không overwrite | Confusion | Occasional | Important |
| A4 | Upload ảnh format giả (extension đúng, content sai) | User rename .exe thành .jpg rồi upload | **Server-side validation** kiểm tra MIME type thực, không chỉ extension. Reject + Toast error: *"Invalid image file."* | Security risk | Rare | **Critical** |
| A5 | Mockup List data stale sau tab switch | User ở Mockup List → mở tab khác → quay lại (không refresh) | List data giữ nguyên (không auto-refresh). Nếu mockup đã bị xóa/edit ở tab khác → data stale cho đến khi user refresh hoặc trigger action | Bad UX | Occasional | Nice-to-have |

## Category B: State Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| B1 | Welcome screen video fail load | Video URL invalid hoặc CDN down | Video area hiển thị **static fallback image** (screenshot/poster frame). CTA "Create your first mockup" vẫn hoạt động bình thường | Bad UX — no critical impact | Rare | Nice-to-have |
| B2 | Modal state khi browser navigate back | User mở Select Mockup Modal → browse ảnh → click browser Back | Modal đóng (hoặc history.pushState để handle modal state). Quay về Mockup List / Welcome. Upload đã hoàn tất giữ lại | Bad UX — unexpected behavior | Occasional | Important |
| B3 | Cross-tab selection state khi switch tab nhanh | User select 3 ảnh ở tab Upload → switch tab Template → select 2 templates → switch lại Upload | Selection state **persist** cho cả 2 tabs. Bottom bar luôn hiển thị tổng 5 items (3 uploaded + 2 templates). Không bị reset khi switch | Data loss — mất selection | Frequent | **Critical** |
| B4 | Mockup List scroll position khi quay lại | User scroll đến batch 5 (100 items) → click mockup → edit → save → redirect về List | List reload từ đầu (batch 1). Scroll position **không restore**. Back-to-top button logic reset | Bad UX | Occasional | Nice-to-have |

## Category C: UI Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| C1 | Modal responsive — small screen | User mở modal trên màn hình kích thước nhỏ | Modal thích ứng responsive layout (mở rộng toàn màn hình hoặc thu gọn lưới/thanh danh mục theo thiết kế responsive trong Figma) để không tràn khung. | Bad UX — overflow | Occasional | Important |
| C2 | Upload progress bar bị cắt | Card width quá hẹp cho progress bar | Progress bar min-width = card width. Luôn fit trong card bounds | Bad UX | Rare | Nice-to-have |
| C3 | Template category sidebar active state khi search | User chọn "Men's clothing" → search "hoodie" → kết quả show hoodies from all categories | Category active state **giữ nguyên** (Men's clothing highlighted). Search filter within category. Không cross-category search | Confusion | Occasional | Important |
| C4 | Bottom bar thumbnail overflow | User select > 10 ảnh/templates | Bottom bar thumbnail carousel scrollable (horizontal). Hiển thị arrows prev/next. Counter badge (+N) nếu overflow | Bad UX — thumbnails bị che | Occasional | Important |

## Category D: Business Logic Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| D1 | Add to editor với 0 selected (race condition) | User deselect all ngay trước khi click "Add to editor" (button chưa kịp disable) | **Debounce + re-check** selection count trước khi navigate. Nếu count = 0 → abort, button về disabled. Không tạo empty mockup | Broken state | Rare | Important |
| D2 | Add to editor với nhiều images — tạo bao nhiêu mockups? | User select 5 ảnh uploaded + 3 templates = 8 images | System tạo **8 mockup variants** independents, hiển thị trong carousel (Multi-Mockup Carousel). Mỗi mockup 1 base image | Confusion nếu không rõ | Frequent | **Critical** |
| D3 | Close modal khi upload đang chạy — server cleanup | User upload 200 ảnh → đóng modal khi ≈ 150 ảnh xong | Client abort pending HTTP requests. Server cleanup: ảnh đã upload thành công (150) → **giữ lại** persistent library. Ảnh đang upload dở (partial) → **server-side cleanup** (cron job hoặc immediate) | Server storage waste | Occasional | Important |
| D4 | Cancel creation khi đã ở Canvas Editor | User đã "Add to editor" → ở Canvas Editor → muốn cancel | Không có explicit "Cancel" ở Canvas Editor. User dùng browser Back hoặc navigate away → popup confirm (Save Mockup & Leave Page Confirmation EC#6). Mockup chưa Save = chưa tồn tại trong Mockup List | Confusion | Occasional | Important |

## Category E: Error Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| E1 | Mockup List API timeout khi initial load | User truy cập module lần đầu → API /mockups timeout | Loading skeleton hiển thị. Sau timeout → Toast error: *"Failed to load mockups. Please refresh."* + Retry button. Không incorrectly show Welcome (mockup_count unknown ≠ 0) | Broken flow — user thấy Welcome khi thực ra có mockups | Rare | **Critical** |
| E2 | Template API trả về empty data cho category hợp lệ | Backend chưa seed data cho Men's clothing | Hiển thị **Coming Soon** state (Select Mockup Template EC#1): *"Stay tuned! New mockups are coming soon."* Không hiện error toast | Bad UX | Rare | Important |
| E3 | File Picker dialog bị block bởi browser | Popup/file dialog bị browser block | Fallback: inline file input element. Thông báo user cho phép popups nếu cần | Cannot upload | Rare | Important |

---

## Priority Matrix

| Priority | Count | Edge Cases |
|----------|-------|------------|
| **Critical** | 4 | A4, B3, D2, E1 |
| **Important** | 11 | A1, A2, A3, B2, C1, C3, C4, D1, D3, D4, E2, E3 |
| **Nice-to-have** | 4 | A5, B1, B4, C2 |

## Integration Actions

| Action | Edge Cases | Target |
|--------|-----------|--------|
| **Added as AC** | A4 → Upload Mockup Image (server-side MIME validation), B3 → Confirm & Open Editor (cross-tab selection persist), D2 → Confirm & Open Editor (multi-image = multi-mockup), E1 → Welcome Onboarding+Mockup List (loading vs empty state distinction) | 4 stories updated |
| **Flagged for PO** | D2 (confirm: 8 images = 8 mockups, hay user chọn số?) | PO decision |
| **Flagged for Techlead** | D3 (server-side cleanup strategy cho partial uploads) | Architecture decision |
| **Deferred** | A5, B1, B4, C2 | Nice-to-have — backlog |
