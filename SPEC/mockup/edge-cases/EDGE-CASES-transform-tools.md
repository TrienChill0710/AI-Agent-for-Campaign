# Edge Case Analysis: Transform Tools

**Sprint:** SPRINT-01
**Feature:** Skew, Perspective, Warp — Tools, Reset, Conflict Warning
**Date:** 2026-03-20
**Features Covered:** Skew Tool, Transform Reset, Transform Conflict Warning, Perspective Tool, Warp Tool

---

## Category A: Data Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| A1 | Warp mesh data — precision loss | User drag mesh handles với sub-pixel precision → Done → open lại | Mesh handle positions stored với **đủ precision** (float, min 2 decimal places). Mở lại Warp → handles đúng vị trí đã lưu. Không rounding errors visible | Visual shift | Occasional | Important |
| A2 | Perspective FoV — extreme values | User set FoV stepper đến max (range TBD) | Canvas hiển thị perspective rất sâu — print area có thể gần vanishing point. **Visual distortion obvious**. User tự adjust. Không cần warning (khác Skew combined limit) | Bad visual | Occasional | Important |
| A3 | Transform data format — backward compatibility | API schema change cho Skew (2 params) vs. Perspective (4 params) vs. Warp (3 sliders + mesh + anchors) | Mỗi tool type có **riêng schema**. Transform field lưu `{ type: "skew"|"perspective"|"warp", data: {...} }`. Old mockups không có `type` → default no-transform | Data migration | Rare | Important |
| A4 | Warp anchor — double-click precision on touch/trackpad | User double-click tạo anchor nhưng misclick → anchor ở sai vị trí | Anchor **draggable** sau khi tạo. User drag anchor đến vị trí đúng. Hoặc: right-click anchor → "Delete anchor" context menu | Bad UX | Occasional | Important |

## Category B: State Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| B1 | Undo/Redo stack khi nested transforms | User ở Skew: preset → slider → undo → slider lại → Done. Global undo | **Skew session stack** (local): mỗi action 1 entry (preset, slider change, handle drag). Done → flush thành **1 action** vào global stack. Global undo → rollback entire Skew session (1 step) | Unexpected undo | Frequent | **Critical** |
| B2 | Conflict replace + artwork | Print area có Skew + artwork rendered → switch to Perspective (Apply) | Conflict replaces **transform only**. Artwork reference **giữ nguyên**. Perspective apply → artwork re-render với perspective (new transform). Artwork không bị mất | Artwork lost | Occasional | **Critical** |
| B3 | Tooltip dismiss + keyboard shortcut | Tooltip "Got It" chưa click → user ấn ⌘Z (trying undo) | Tooltip blocks interaction. ⌘Z **không hoạt động** khi tooltip active. User phải click "Got It" trước. Tooltip = modal overlay | Frustrating UX | Frequent | Important |
| B4 | Browser zoom vs. Canvas zoom trong Transform screen | User ở Skew screen → browser zoom 150% (Cmd+) | Transform UI scale theo browser zoom. Slider, panel, canvas all scale. Giá trị Skew không ảnh hưởng. Canvas content position correct vì dùng canvas coords | Layout broken | Occasionally | Important |
| B5 | Reset + Conflict — Reset clears for conflict check | User has Skew H=15° → Reset (H=0°, V=0°) → Done → check conflict | **✅ PO-EC-05 Resolved:** Reset + Done khi all values = default → **xoá transform entry**. Conflict check không trigger vì entry không tồn tại. Logic: `isDefaultValues(data) ? deleteEntry() : saveEntry()` | ~~False conflict~~ Resolved | Occasional | ~~Important~~ Resolved |

## Category C: UI Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| C1 | Skew/Perspective slider — rapid drag overshooting | User kéo slider rất nhanh từ 0° → 45° → quá → quay lại | Slider track follows cursor. Value clamp tại boundary (±45° cho Skew). RAF throttle visual updates. Canvas auto-apply lag tối đa 1 frame | Laggy feel | Occasional | Important |
| C2 | Warp mesh handles — overlapping | User drag mesh handle sát handle khác → 2 handles overlap | Mỗi điểm kéo có vùng nhận diện độc lập; khi các điểm chồng nhau, điểm nằm trên cùng (hoặc được thao tác gần nhất) được ưu tiên chọn. | Cannot select handle | Occasional | Important |
| C3 | Transform screen — viewport quá nhỏ | Cửa sổ trình duyệt quá hẹp khi đang ở màn hình Transform | Bảng điều khiển bên phải thích ứng hoặc cho phép cuộn để không bị cắt mất tùy chọn (theo thiết kế responsive trong Figma). | Panel overflow | Rare | Important |
| C4 | Warp canvas — 3×3 mesh rendering performance | Complex warp distortion + large print area image | GPU-based mesh rendering. `three.js` hoặc WebGL displacement map. Target: 60fps during handle drag. Fallback: reduce preview quality during drag, full quality on release | Performance | Occasional | Important |

## Category D: Business Logic Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| D1 | Conflict warning — Done nhưng không thay đổi gì | User confirm Apply → vào Perspective → không chỉnh gì → Done | **✅ Resolved (Confirm & Replace):** Apply xoá Skew vĩnh viễn ngay lập tức. Done với Perspective = default → không lưu Perspective → mockup không còn transform nào. User đã được cảnh báo và confirm trước khi apply — đây là informed decision | ~~Data loss~~ Resolved by confirmation | Occasional | ~~**Critical**~~ Resolved |
| D2 | Transform per print area per mockup | User có 2 print areas. PA1 có Skew, PA2 chưa có | Transform data lưu **per print area**. Conflict check chỉ kiểm tra **print area đang selected**. PA1: conflict popup nếu switch tool. PA2: no conflict. Independent | Confusion | Frequent | Important |
| D3 | Warp Strength 0° nhưng có anchor distortion | User tạo anchors, drag local distortion, nhưng Strength slider = 0° | Mesh vẫn bị distort bởi anchor drag (local displacement). Reset button **active** (vì anchors exist — check `anchors.length > 0`). Slider 0° ≠ no distortion nếu có manual anchor adjustments | Confusion | Occasional | Important |
| D4 | Combined Skew limit — exactly 60° | H=30°, V=30° → combined = 60° (exactly at limit) | **Over limit** triggered (thresholds: warn ≥50°, over ≥60°). Slider đỏ. Toast warning 1 lần. User có thể continue | Boundary ambiguity | Rare | Nice-to-have |

## Category E: Error Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| E1 | Done API — concurrent conflict | User A Done Skew, User B Done Perspective cùng print area | **Last-write-wins**. User A thấy Skew. User B Done → overwrite thành Perspective. User A F5 → Perspective hiển thị. Không detect real-time | Data overwrite | Rare | Important |
| E2 | Warp mesh render crash | WebGL context lost during warp mesh rendering | Fallback: display warp result as static image (server-side render). Toast: *"3D preview unavailable. Changes will still apply."* Done button still works | Cannot preview | Rare | Important |

---

## Priority Matrix

| Priority | Count | Edge Cases |
|----------|-------|------------|
| **Critical** | 3 | B1, B2, D1 |
| **Important** | 14 | A1, A2, A3, A4, B3, B4, B5, C1, C2, C3, C4, D2, D3, E1, E2 |
| **Nice-to-have** | 1 | D4 |

## Integration Actions

| Action | Edge Cases | Target |
|--------|-----------|--------|
| **Added as AC** | B1 → Transform Tools (Skew/Perspective/Warp) (scoped undo stack, flush on Done), B2 → Transform Conflict Warning (conflict replaces transform only, artwork preserved), D1 → Transform Conflict Warning (warning: Apply is destructive even if no change made) | 4 stories updated |
| **Flagged for PO** | ✅ B5 Resolved (Reset + Done = xoá entry), ✅ D1 Resolved (Confirm & Replace — Apply xoá config cũ ngay lập tức, user đã confirm trước) | All resolved |
| **Flagged for Techlead** | C4 (Warp mesh GPU rendering strategy), A3 (transform data schema design) | Architecture decisions |
| **Deferred** | D4 | Backlog |
