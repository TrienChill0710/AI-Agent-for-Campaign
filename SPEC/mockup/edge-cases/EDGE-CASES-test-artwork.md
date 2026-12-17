# Edge Case Analysis: Test with Artwork

**Sprint:** SPRINT-01
**Feature:** Test with Artwork — Preview Upload, Artwork Render, Replace/Edit, Multi-Print-Area Preview
**Date:** 2026-03-20
**Features Covered:** Preview Test Artwork, Replace & Edit Artwork Placement, Multi-Print Area Preview, Test with Artwork (Toolbar)

---

## Category A: Data Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| A1 | Artwork upload — animated GIF/APNG | User upload animated GIF as artwork | Render **first frame** only. Artwork static. Không support animation trên print area (print production constraint). Nếu reject → Toast: *"Animated images not supported."* | Confusion | Rare | Important |
| A2 | Artwork quality check — print area resize sau upload | User upload artwork (pass quality) → resize print area lớn hơn → quality check fail | **Re-evaluate quality** sau mỗi print area resize. Scale ratio recalculate. Nếu print area lớn hơn → ratio tăng → có thể trigger warning/error mới. Real-time indicator update | Missed quality issue | Frequent | **Critical** |
| A3 | Artwork data — cross-mockup independence | User test artwork trên Mockup #1 → switch carousel → Mockup #2 có cùng print area | Artwork bound **per print area per mockup**. Mockup #2 chưa test → empty state. Artwork không auto-share cross-mockup. User phải test riêng | Confusion | Frequent | Important |
| A4 | Artwork file reference — file deleted khỏi server | User upload artwork → artwork render → admin delete file → user F5 | Artwork reference broken. Preview hiển thị **broken image placeholder**. Toast: *"Artwork file not found."* + CTA "Replace image" | Broken preview | Rare | Important |

## Category B: State Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| B1 | Editor toolbar upload vs. Preview upload — sync | User upload artwork từ toolbar (Test with Artwork (Toolbar)) → switch Preview | Preview mode hiển thị **artwork đã upload** (auto-sync). Không empty state. Right panel shows rendered artwork + hover actions | Artwork not synced | Frequent | **Critical** |
| B2 | Replace artwork → quality check re-run | User replace artwork với ảnh nhỏ hơn | Quality check chạy lại cho ảnh mới. Toast warning/error cập nhật. Old quality status cleared | Miss quality warning | Frequent | **Critical** |
| B3 | Edit artwork placement → back to Preview | User click "Edit artwork placement" → navigate về Editor → chỉnh 9-grid alignment + Artwork fill → switch Preview | Preview re-render artwork với **new placement settings** (anchor point + Fill/Fit mode). Canvas composite update | Stale preview | Frequent | Important |
| B4 | Multi print area preview — không đủ artwork | Mockup có 3 print areas, user chỉ test artwork trên PA1 | Preview hiển thị: PA1 = artwork rendered, PA2 = empty state, PA3 = empty state. User cần test riêng cho từng PA. **Không auto-apply artwork cho PAs khác** | Confusion | Frequent | Important |
| B5 | Duplicate Print Area | User duplicate 1 print area đã có sẵn trên canvas thành 1 PA mới | PA mới được thêm vào mockup. Chức năng Test artwork vẫn hoạt động bình thường trên **tổng số print area đã có** (độc lập giữa PA gốc và PA copy). Test artwork preview list sẽ hiển thị đủ số lượng PA hiện tại | Missing PA in list | Occasional | Important |

## Category C: UI Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| C1 | Preview card — print area dashed border overlap với artwork | Artwork rendered nhưng print area border vẫn hiển thị | Preview mode: print area border hiển thị dạng **dashed** → artwork render **bên trong** dashed border. Border là visual indicator, không phải content. OK to overlap | Visual confusion | Occasional | Nice-to-have |
| C2 | Artwork quality toast warning — long text truncation | Warning/Error message quá dài | Message text **wrap** (multi-line) gọn trong toast. Thường Toast widget có max-width, tự động rớt dòng cho các text dài | Text cut off | Occasional | Important |
| C3 | Preview card responsive — very long mockup name | Mockup name > 50 chars hiển thị ở left panel label | Truncate với "..." — max 1 line. Full name hiển thị khi hover (tooltip), giữ kích thước chữ ổn định theo Figma | Overflow | Occasional | Important |
| C4 | Hover overlay on artwork — touch device | User ở iPad/touch → không có hover | Hover actions ("Replace image", "Edit placement") → cần **alternative trigger**: single tap hiển thị overlay. Tap outside dismiss | Cannot access actions | Occasional | Important |

## Category D: Business Logic Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| D1 | Test artwork từ toolbar (Test with Artwork (Toolbar)) khi print area locked | Print area locked (🔒) → click "Test with artwork" toolbar button | **Cho phép** — Test with artwork không modify transform/position. Artwork upload + render vẫn hoạt động. Lock chỉ disable move/resize/transform | Blocked test | Occasional | Important |
| D2 | Artwork Fill mode + Aspect ratio mismatch extreme | Artwork rất dọc (vd. tỷ lệ 1:20) → Print area hình vuông → Fill mode | Fill: artwork scale để cover → chỉ thấy dải ngang nhỏ ở vùng trung tâm theo điểm neo. User nên switch to Fit hoặc adjust 9-grid placement. Không auto-suggest | Bad visual | Occasional | Important |
| D3 | Multi print area carousel — sync artwork state | User ở Preview mode → carousel hiển thị multiple PAs | Carousel preview chỉ hiển thị **mockup-level preview** (composite view). Chuyển giữa PAs trong preview: indicator hiển thị PA nào đang active. Mỗi PA có artwork state riêng | Confusion | Frequent | Important |
| D4 | Artwork upload size — memory constraint | User upload ảnh độ phân giải 4K (vd. 4000×3000, ~20MB) | Tối ưu bản hiển thị xem trước trên trình duyệt để tránh tràn bộ nhớ/lag, trong khi vẫn giữ nguyên file gốc trên hệ thống để phục vụ xuất in. | Performance/crash | Occasional | Important |

## Category E: Error Edge Cases

| # | Edge Case | Trigger | Expected Behavior | Impact | Likelihood | Priority |
|---|-----------|---------|-------------------|--------|------------|----------|
| E1 | Artwork render timeout — complex composite | Print area có mask + transform + blending mode + artwork → composite render chậm | Loading indicator trên preview. Timeout 10s → Toast: *"Rendering took too long. Try simplifying print area."* Artwork vẫn saved — render retry khi có resources | Slow preview | Rare | Important |
| E2 | Replace artwork fail mid-upload | User click "Replace image" → file picker → select → upload fail | Toast error: *"Upload failed."* **Old artwork giữ nguyên** — không bị clear. User retry hoặc keep old | Lost artwork | Occasional | Important |

---

## Priority Matrix

| Priority | Count | Edge Cases |
|----------|-------|------------|
| **Critical** | 3 | A2, B1, B2 |
| **Important** | 13 | A1, A3, A4, B3, B4, C2, C3, C4, D1, D2, D3, D4, E1, E2 |
| **Nice-to-have** | 1 | C1 |

## Integration Actions

| Action | Edge Cases | Target |
|--------|-----------|--------|
| **Added as AC** | A2 → Preview Test Artwork (re-evaluate quality on PA resize), B1 → Test with Artwork (Toolbar)+Preview Test Artwork (artwork sync between Editor toolbar and Preview), B2 → Replace & Edit Artwork Placement (quality re-check on replace) | 3 stories updated |
| **Flagged for PO** | B4 (multi PA — auto-apply artwork to other PAs or per-PA only?) | PO decision |
| **Flagged for Techlead** | D4 (client-side image downscale strategy), E1 (composite render optimization) | Architecture decisions |
| **Deferred** | C1 | Backlog |
