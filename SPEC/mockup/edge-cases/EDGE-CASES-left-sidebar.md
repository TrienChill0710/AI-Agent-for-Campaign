# Edge Case Analysis: Left Sidebar & Layers

**Sprint:** SPRINT-01
**Feature:** Left Sidebar Navigation, Layer Panel, Layer Selection/Properties, Context Menu, Background Color Picker
**Date:** 2026-03-20
**Features Covered:** Left Sidebar Navigation, Layer Panel Management, Layer Selection & Properties, Layer Context Menu, Background Color Picker

---

## Category A: Data Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| A1 | Layer rename — emoji và unicode | User rename layer thành "🎨 Front Print" hoặc Chinese characters | Chấp nhận — UTF-8 support. Hiển thị chính xác. Max 255 chars tính theo **character count** (không phải byte) | Bad UX — text bị cắt | Occasional | Important |
| A2 | Layer state serialization khi Save | Save mockup → layer order, lock, visibility, names persist? | **Đầy đủ**. Save API gửi full layer state: order, lock status, visibility status, custom names. Reload → restore chính xác | Data loss — layer config mất | Frequent | **Critical** |
| A3 | Color picker — hex input validation | User nhập "#GGGGGG" hoặc "not-a-color" vào hex input | Reject invalid hex. Input border đỏ. Revert về màu trước đó. Chỉ chấp nhận valid hex: #RGB hoặc #RRGGBB | Bad UX | Occasional | Important |

## Category B: State Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| B1 | Layer ⋮ icon — click vs hold+drag race condition | User nhấn giữ nhẹ nút ⋮ rồi thả ra | Phân tách rạch ròi ngưỡng thao tác: **click đơn** → mở Context Menu; **nhấn giữ và kéo** → chuyển sang chế độ sắp xếp thứ tự lớp (`reorder mode`). | Wrong action | Frequent | **Critical** |
| B2 | Multi-select + Delete via context menu | User select 5 layers (⌘+Click) → right-click → Delete | Delete **tất cả** 5 layers selected. Canvas cập nhật. Undo (⌘Z) restore tất cả 5 | Partial delete | Occasional | Important |
| B3 | Lock layer → try transform tool | User lock print area (🔒) → click Skew trên toolbar | Toolbar button Skew **disabled** khi print area locked. Hoặc: mở Skew screen nhưng hiển thị warning "Unlock print area to transform" | Confusion | Occasional | Important |
| B4 | Background color picker — transparent (0% opacity) | User set background opacity = 0% | Background effectively **invisible**. Canvas hiển thị checkered pattern (transparency indicator) như Photoshop. Print area / artwork vẫn render normally | Confusion | Occasional | Important |
| B5 | Drag layer reorder — Between mask groups | User drag layer từ mask group A vào mask group B | Layer rời group A (nếu group A chỉ còn Eclipse → auto-dissolve). Layer gia nhập group B (nằm trên Eclipse B). Canvas cập nhật clipping | Complex state | Rare | Important |

## Category C: UI Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| C1 | Sidebar toggle animation — mid-collapse click | User click collapse sidebar → đang animate → click lại | **Debounce** toggle action. Ignore click khi đang animate. Hoặc: reverse animation smoothly | Glitchy UI | Occasional | Important |
| C2 | Layer panel scroll + rename active | User scroll layer panel khi đang rename layer (inline input active) | Input **giữ active** — scroll không cancel rename. Input scrolls cùng panel. Focus maintained | Lost focus | Occasional | Important |
| C3 | Context menu + layer panel scroll conflict | Right-click layer gần bottom → context menu mở → user scroll panel | Context menu **đóng** khi scroll. User right-click lại sau scroll để mở menu mới. Menu position re-calculate | Menu mispositioned | Occasional | Important |
| C4 | Color picker gradient — hue slider edge | User kéo hue slider đến tận cùng (0° hoặc 360°) | 0° = 360° = Red. Slider wrap-around có thể gây nhảy. Implement smooth wrapping tại boundary | Color jump | Rare | Nice-to-have |

## Category D: Business Logic Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| D1 | Context menu action "Bring to Front" khi đã ở top | Layer đã ở trên cùng → user chọn "Bring to Front" | **No-op** — position không thay đổi. Hoặc: action disabled/greyed khi layer đã ở top. Tương tự Send to Back khi ở bottom | Confusion | Frequent | Important |
| D2 | Show/Hide toggle + Artwork preview | User hide print area → switch Preview tab | **✅ PO-EC-03 Resolved:** Hidden PA = hidden trong Preview (consistent). Toast info: *"1 print area is hidden. Unhide in Layer Panel to see it."* auto-dismiss 5s | ~~Confusion~~ Resolved | Occasional | ~~Important~~ Resolved |
| D3 | Lock + Properties panel — selective disable | Lock print area → Properties panel Transform disabled, Opacity/Blending enabled | **Correctly scoped lock:** Transform (W, H, Rotation, Flip) = disabled. Alignment = disabled. Appearances (Opacity, Blending mode) = enabled. Artwork placement/fill = enabled | Inconsistent behavior | Frequent | **Critical** |
| D4 | Delete via context menu — Background layer excluded | User Select All (⌘A) → right-click → Delete | ⌘A selects all **except Background**. Delete removes all non-Background layers. Background remains. Canvas → empty state nếu chỉ còn Background | Data loss | Occasional | Important |

## Category E: Error Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| E1 | Drag reorder — drop at invalid position | User drag layer → drop bên ngoài layer panel | Cancel drag → layer reverts to original position. No state change | Unexpected reorder | Occasional | Important |
| E2 | Color picker API save fail | User pick color → system auto-save background color → fail | Optimistic UI: canvas shows new color. API fail → **revert** canvas to previous color. Toast error: *"Failed to update background."* | Color reset unexpected | Rare | Important |

---

## Priority Matrix

| Priority | Count | Edge Cases |
|----------|-------|------------|
| **Critical** | 3 | A2, B1, D3 |
| **Important** | 14 | A1, A3, B2, B3, B4, B5, C1, C2, C3, D1, D2, D4, E1, E2 |
| **Nice-to-have** | 1 | C4 |

## Integration Actions

| Action | Edge Cases | Target |
|--------|-----------|--------|
| **Added as AC** | A2 → Save Mockup & Leave Page Confirmation (save includes full layer state), B1 → Layer Panel Management (phân tách rạch ròi click mở menu và kéo thả đổi thứ tự), D3 → Layer Selection & Properties (lock scope: transform disabled, appearances enabled) | 3 stories updated |
| **Flagged for PO** | ✅ D2 Resolved (hidden PA = hidden in Preview + toast warning) | All resolved |
| **Flagged for Techlead** | B5 (drag between mask groups — dissolve/join logic) | Architecture decision |
| **Deferred** | C4 | Backlog |
