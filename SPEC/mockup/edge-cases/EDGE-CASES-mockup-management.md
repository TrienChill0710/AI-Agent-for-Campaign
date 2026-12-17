# Edge Case Analysis: Mockup Management

**Sprint:** SPRINT-01
**Feature:** Save, Rename, Delete, Open/Update Mockup + Edit Title
**Date:** 2026-03-20
**Features Covered:** Edit Mockup Title, Save Mockup & Leave Page Confirmation, Rename Mockup from List, Delete Mockup, Open & Update Mockup

---

## Category A: Data Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| A1 | Save khi Print Area có pending Transform | User ở Canvas Editor, mở Skew → chỉnh slider → **không Done** → browser back → click Save | Transform **chưa persist** (chỉ persist khi Done). Save lưu mockup **không có** transform mới. User có thể mất transform changes | Data loss | Occasional | **Critical** |
| A2 | Rename title — special characters (XSS) | User nhập `<script>alert('xss')</script>` vào title | **Sanitize** server-side và client-side. Escape HTML entities. Hiển thị text as-is (sanitized). Không execute scripts | Security risk | Rare | **Critical** |
| A3 | Title counter persistence sau browser refresh | User tạo Mockup #1, #2, #3 → F5 refresh → tạo mockup mới | Counter lấy từ **server state** (tổng số mockup đã tạo bởi user). Không rely on client session. Mockup mới = "Mockup #4" | Counter reset — duplicate names | Occasional | Important |
| A4 | Delete cascade — shared artwork references | Delete mockup có artwork reference dùng chung với mockup khác | Delete **chỉ xóa mockup** + print area config. Artwork file trên storage **không xóa** nếu referenced bởi mockup khác. Server-side reference counting | Data loss — artwork biến mất | Rare | Important |

## Category B: State Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| B1 | Open mockup → edit → navigate back → open lại | User edit print area → back (discard changes) → open same mockup | Load data từ **last saved state** (API GET). Changes vừa discard không còn. User thấy version cũ | Confusion | Frequent | Important |
| B2 | Delete mockup đang được edit ở tab khác | User A edit mockup 1 (tab 1), User B delete mockup 1 (tab 2) | Tab 1: Khi user A thao tác tiếp → API call fail → Toast: *"This mockup has been deleted."* Auto-redirect về Mockup List sau 3s | Data loss — user A mất work | Occasional | **Critical** |
| B3 | Rename trong editor vs. rename từ list — sync | User rename mockup trong editor (Edit Mockup Title) → save → về list → tên mới hiển thị? | Có. Save mockup ghi title vào DB. Mockup List reload từ API → hiển thị tên mới. **Bidirectional sync** qua Save action | Bad UX — tên cũ | Frequent | Important |
| B4 | Back-to-back delete nhanh | User delete 3 mockups liên tiếp (chưa đợi API response) | Delete button disabled khi đang loading (per card). Toast stack (max 3). Grid re-layout progressive. **Không block** user từ hover card khác | Bad UX | Occasional | Important |

## Category C: UI Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| C1 | Inline rename + Sort by Alphabetical | User rename "Z-mockup" → "A-mockup" khi sort = A-Z | Sau confirm → card **re-position** trong grid theo sort mới. Smooth transition animation (card slide). User có thể mất visual tracking | Confusion | Occasional | Important |
| C2 | Delete modal overlay — keyboard focus trap | User mở delete modal → Tab key navigation | Focus **trapped** trong modal. Tab cycles qua Cancel/Delete buttons. Esc → Cancel. **Accessibility requirement** | Accessibility | Frequent | Important |
| C3 | Toast notification overlap với bottom float bar | Save toast + Delete toast + bottom float bar cùng hiển thị | Toast position: **bottom-right**. Bottom float bar: **bottom-center**. Không overlap. Nếu viewport hẹp → toast shift lên | UI overlap | Rare | Nice-to-have |

## Category D: Business Logic Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| D1 | Save button re-enabled sau delete print area rồi re-add | Delete all PAs → Save disabled → Add 1 PA → Save enabled lại | Save button state **reactive** — subscribe to print area count change. Re-evaluate trên mỗi add/delete action | Cannot save | Frequent | **Critical** |
| D2 | Update mockup vs. Create mockup — toast text | User open existing mockup → edit → save | Toast: *"Mockup updated"* (không phải "Mockup created"). Differentiate create vs. update trong API response | Confusion | Frequent | Important |
| D3 | Rename khi đang ở inline edit → click Delete icon | User click pen ✏️ (rename active) → mouse hover ra ngoài → click trash 🗑 | Rename input **cancel** (revert). Delete confirmation modal mở. 2 actions không overlap | Broken state | Rare | Important |

## Category E: Error Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| E1 | Save API 413 Payload Too Large | Mockup có nhiều print areas + complex transforms → request body quá lớn | Toast error: *"Mockup data too large. Try reducing print areas."* User ở lại editor | Cannot save | Rare | Important |
| E2 | Rename API return 409 conflict (future: if unique enforced) | Server enforce unique name (future change) | Toast error: *"Name already exists."* Input giữ active — user sửa tên khác. **Current phase: không áp dụng** (tên cho phép trùng) | Bad UX | Rare | Nice-to-have |

---

## Priority Matrix

| Priority | Count | Edge Cases |
|----------|-------|------------|
| **Critical** | 4 | A1, A2, B2, D1 |
| **Important** | 10 | A3, A4, B1, B3, B4, C1, C2, D2, D3, E1 |
| **Nice-to-have** | 2 | C3, E2 |

## Integration Actions

| Action | Edge Cases | Target |
|--------|-----------|--------|
| **Added as AC** | A1 → Save Mockup & Leave Page Confirmation (Save only persist Done transforms), A2 → Edit Mockup Title+Rename Mockup from List (sanitize title input), D1 → Save Mockup & Leave Page Confirmation (reactive Save button state), D2 → Save Mockup & Leave Page Confirmation (toast text differentiate create/update) | 3 stories updated |
| **Flagged for Techlead** | A4 (artwork reference counting on delete), B2 (concurrent editing detection strategy) | Architecture decisions |
| **Deferred** | C3, E2 | Backlog |
