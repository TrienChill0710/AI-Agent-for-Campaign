# Edge Case Analysis: Canvas Editor & Print Area

**Sprint:** SPRINT-01
**Feature:** Canvas Editor — Add Print Area, Configure Print Area, Multi-Mockup Carousel
**Date:** 2026-03-20
**Features Covered:** Add Print Area, Configure Print Area, Multi-Mockup Carousel

---

## Category A: Data Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| A1 | Print area W/H input — decimal values | User nhập "360.5" vào W field | Chấp nhận integer only. Round về 361 hoặc reject decimal. Input validation: chỉ cho phép số nguyên dương | Bad UX | Occasional | Important |
| A2 | Print area W/H input — giá trị 0 hoặc negative | User nhập "0" hoặc "-10" vào W | Reject → revert về giá trị cũ. Không cho phép `≤ 0`, phải đạt giá trị tối thiểu hợp lệ của vùng in. | Broken state | Occasional | **Critical** |
| A3 | Copy/Paste properties — clipboard expiry | User copy properties, chuyển trang, quay lại, paste | Clipboard data persist **trong session**. Nếu session reset → clipboard trống → Paste disabled. Không cross-session | Data loss | Rare | Nice-to-have |
| A4 | Mockup variant canvas state khi thêm mockup mới | User config phức tạp (3 print areas, transforms, masks) → click "+" add mockup mới → quay lại | Mỗi variant lưu **full state** (print areas, layers, transforms, artwork, properties). State load/unload khi switch. Memory management: lazy load, không giữ all states in memory | Data loss | Frequent | **Critical** |
| A5 | Blending mode "Hollow" — custom render | Developer implement Hollow mode | Hollow không phải CSS mix-blend-mode standard. Cần **custom render**: chỉ hiển thị outline/border của print area content. Dev confirm implementation approach | Visual glitch | Occasional | Important |

## Category B: State Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| B1 | Zoom + Print area position sync | User zoom to 200% → drag print area → zoom back to 100% | Print area position stored in **canvas coordinates** (không phải viewport). Zoom chỉ thay đổi viewport scale, không thay đổi actual position. Properties panel hiển thị giá trị canvas coords | Position drift | Frequent | **Critical** |
| B2 | Undo delete → restore full state | User delete print area (có artwork + mask + transform) → ⌘Z | Undo restores print area **với toàn bộ state**: position, size, artwork reference, mask associations, transform values, appearances. Không chỉ restore "empty" print area | Partial restore | Occasional | **Critical** |
| B3 | Hand tool → Cursor tool keyboard shortcut | User ở Hand tool mode → nhấn V (hoặc shortcut switch) | Switch về Cursor (Select) mode. Canvas cursor về default. Hover print area → hiện selection outline | Bad UX | Frequent | Important |
| B4 | Multiple print areas + selection ambiguity | Click vào vùng overlap của 2 print areas chồng nhau | Select print area ở **trên cùng** (topmost layer). User dùng Tab hoặc layer panel để select underlying print area | Confusion | Occasional | Important |
| B5 | Resize print area khi Constrain proportions ON + drag corner vs edge | User bật 🔗 → drag edge handle (không phải corner) | **Corner drag**: W/H resize giữ tỷ lệ. **Edge drag**: chỉ 1 chiều thay đổi, chiều kia auto-calc theo ratio. Dev cần clarify: edge drag khi constrain ON → có constrain không? | Inconsistent behavior | Occasional | Important |

## Category C: UI Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| C1 | Smart guide performance với 10+ print areas | Canvas có >10 print areas, user drag 1 | Chỉ tính và hiển thị smart guides cho các print areas **trong hoặc gần vùng nhìn hiện tại** để đảm bảo thao tác kéo thả mượt mà, không giật lag. | Performance lag | Rare | Important |
| C2 | Toolbar overflow khi viewport hẹp | Cửa sổ trình duyệt hẹp khi mở floating toolbar + bottom bar + panels | Bố cục tự co giãn/thu gọn hoặc gom vào menu mở rộng theo thiết kế Figma để không bị đè chéo UI. | UI overlap | Occasional | Important |
| C3 | Properties panel input focus — Tab order | User gõ W → Tab → focus H → Tab → focus Rotation | Logical tab order qua tất cả input fields. Enter hoặc Tab = confirm + move to next. Escape = cancel edit, revert | Bad UX | Frequent | Important |
| C4 | Carousel active indicator khi bị che | Mockup carousel có > 8 items, active mockup nằm ở position 12 (ngoài viewport) | Carousel **auto-scroll** để active mockup luôn visible. Khi user click "+" thêm mockup → carousel scroll đến cuối | Confusion — user không thấy active | Occasional | Important |
| C5 | Alignment buttons — multi print area | User select 2+ print areas (nếu hỗ trợ) → click "Align left" | Phase hiện tại: alignment chỉ hỗ trợ **1 print area selected**. Multi-select → alignment buttons **disabled**. Hoặc align relative to each other (future) | Confusion | Rare | Nice-to-have |

## Category D: Business Logic Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| D1 | Flip horizontal/vertical + Artwork | User flip print area có artwork render → artwork cũng bị flip | Flip áp dụng lên **print area container** — artwork bên trong bị mirror. Đây là expected behavior. User cần biết artwork sẽ bị inversed | Confusion | Occasional | Important |
| D2 | Rotation + Smart guide snap | User rotate print area 45° → drag — Smart guides vẫn hoạt động? | Smart guides tính theo **bounding box** (axis-aligned) của rotated print area, không theo rotated edges. Snap position vẫn chính xác. Guides có thể không align hoàn hảo visually | Bad UX | Occasional | Important |
| D3 | Copy + Paste print area cross-mockup | User copy print area ở Mockup #1 → switch carousel → paste ở Mockup #2 | Paste tạo print area mới trên Mockup #2 **với cùng properties** (size, appearances, transform), vị trí dịch chuyển nhẹ để dễ nhận biết. Artwork reference **không copy** (mỗi mockup test artwork riêng) | Confusion | Occasional | Important |
| D4 | Delete all print areas → Save disabled chain | User delete từng print area → print area count = 0 | Canvas quay về Screen 7 (CTA "Add print area"). **Save button disabled** (single mockup). Layer panel chỉ còn Background. Carousel mockup vẫn hiển thị thumbnail base image | Broken flow | Frequent | **Critical** |
| D5 | Duplicate (⌘D) spam | User spam ⌘D liên tục 20 lần | Tạo 20 copies xếp lệch nhau để dễ phân biệt. Layer panel có 20 new entries. Hệ thống xử lý ổn định khi thao tác liên tiếp và hỗ trợ Undo (⌘Z) hoàn tác từng duplicate | Performance | Rare | Nice-to-have |

## Category E: Error Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| E1 | Canvas rendering crash — WebGL/Canvas context lost | GPU issue hoặc browser tab background → canvas context lost | Detect `webglcontextlost` / `contextlost` event → auto-recover: recreate context + re-render từ state. Toast warning: *"Canvas recovered."* Nếu không recover → suggest refresh | Data loss nếu không recover | Rare | **Critical** |
| E2 | Load mockup variant fail (API error) | User click mockup #3 trong carousel → API fail load state | Toast error: *"Failed to load mockup. Please try again."* Carousel giữ highlight ở mockup cũ. Không switch canvas state | Bad UX | Rare | Important |

---

## Priority Matrix

| Priority | Count | Edge Cases |
|----------|-------|------------|
| **Critical** | 6 | A2, A4, B1, B2, D4, E1 |
| **Important** | 13 | A1, A5, B3, B4, B5, C1, C2, C3, C4, D1, D2, D3, E2 |
| **Nice-to-have** | 3 | A3, C5, D5 |

## Integration Actions

| Action | Edge Cases | Target |
|--------|-----------|--------|
| **Added as AC** | A2 → Configure Print Area (kiểm tra số nguyên dương đạt ngưỡng tối thiểu), B1 → Configure Print Area (canvas coords for all position/size), B2 → Add Print Area (undo full state restore), D4 → Configure Print Area+Add Print Area (delete-all → Screen 7 + Save disabled) | 3 stories updated |
| **Flagged for Techlead** | A5 (Hollow blending custom render), C1 (smart guide O(n²) optimization), E1 (canvas context recovery strategy) | Architecture decisions |
| **Deferred** | A3, C5, D5 | Backlog |
