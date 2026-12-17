# Figma Analysis: Transform Conflict Warning Popup

## Metadata

- **Figma Link:** [3.1 Transform Conflict Warning](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=3326-24538&m=dev)
- **Feature:** Transform Conflict Warning — Skew/Perspective/Warp
- **Date:** 2026-03-28
- **Analyzed by:** BA
- **MCP Tools Used:** `get_design_context`, `get_screenshot`

## Screens Identified

| # | Screen Name | Purpose | Figma Frame |
|---|-------------|---------|-------------|
| 1 | Skew Screen + Conflict Warning Popup | Skew edit screen với overlay popup cảnh báo conflict khi user đang có transform khác (Perspective/Warp) | Figma Frame |

## Flow Transitions

```
[Canvas Editor] ──(click Skew trên toolbar)──▶ [Conflict Check]
                                                      │
                                              ┌───────┴───────┐
                                              │               │
                                         Có conflict     Không conflict
                                              │               │
                                              ▼               ▼
                                    [Conflict Warning]   [Skew Screen]
                                         Popup              (direct)
                                              │
                                    ┌─────────┴─────────┐
                                    │                   │
                               Click "Apply"       Click "Cancel"
                                    │                   │
                                    ▼                   ▼
                             [Skew Screen]        [Canvas Editor]
                          (transform cũ xoá vĩnh viễn)  (giữ nguyên)
```

## UI Components

| Component | Type | States | Data Required |
|-----------|------|--------|---------------|
| Overlay Modal | Container (overlay) | visible / hidden | — |
| Modal / Confirmation | Dialog (card) | default | Title, body text (dynamic tool names) |
| "Cancel" Button | Button (outline) | default, hover, active | — |
| "Apply" Button | Button (primary/pink) | default, hover, active | — |
| Skew Panel (right) | Side panel | active (context) | Horizontal/Vertical sliders, Preset grid |
| Top Nav (Skew mode) | Nav bar | Skew mode | Title "Skew", Done button |

## Cấu trúc nội dung & hành vi Modal xác nhận

### Nội dung hiển thị
- **Tiêu đề:** `"Replace current adjustments?"`
- **Nội dung:** `"Applying this will reset your existing [Perspective/Warp] settings."` (hiển thị động tên công cụ biến dạng hiện đang được áp dụng; ví dụ: nếu đang có Perspective → *"Applying this will reset your existing Perspective settings."*).
- **Hành động:**
  - **`Cancel`** (nút phụ): Đóng popup và giữ nguyên biến dạng hiện tại.
  - **`Apply`** (nút chính): Xác nhận xóa biến dạng cũ và chuyển sang công cụ mới.

> *(Chi tiết kích thước, bảng màu, font chữ, đổ bóng và nền mờ overlay tham chiếu trực tiếp trong file Figma.)*

## Context — Xuất hiện trên màn hình công cụ biến dạng mới

Design minh họa popup xuất hiện ngay trên màn hình công cụ mới (vd. **Skew** với thanh trên `"Skew"` + nút `"Done"`, bảng trượt thông số và `6 presets` bên phải) khi người dùng chuyển từ một công cụ biến dạng khác sang.

## Interaction States

| Element | Default | Hover | Active | Disabled | Error |
|---------|---------|-------|--------|----------|-------|
| Overlay backdrop | ✅ | N/A | N/A | N/A | N/A |
| Modal card | ✅ | N/A | N/A | N/A | N/A |
| "Cancel" button | ✅ | ❌ Missing | ❌ Missing | N/A | N/A |
| "Apply" button | ✅ | ❌ Missing | ❌ Missing | N/A | N/A |

## Data Requirements

| Component | Trạng thái / Dữ liệu cần thiết | Ghi chú nghiệp vụ | Required? |
|-----------|--------------------------------|-------------------|-----------|
| Modal title | Tiêu đề cố định `"Replace current adjustments?"` | — | Yes |
| Modal body | Tên công cụ biến dạng đang áp dụng (`Skew` / `Perspective` / `Warp`) | Chèn động vào mẫu câu thông báo | Yes |
| Conflict check | Trạng thái vùng in đã có biến dạng khác mặc định hay chưa | Kiểm tra trước khi mở công cụ mới | Yes |
| Apply action | Xóa thiết lập biến dạng của công cụ cũ | Xóa vĩnh viễn config cũ ngay khi xác nhận | Yes |

## Edge Cases from Design

| # | Observation | Impact | Story Implication |
|---|------------|--------|-------------------|
| 1 | Hover/Active states cho "Cancel" và "Apply" buttons **chưa có** | Tham chiếu pattern chuẩn của Design System | Không block — dùng trạng thái chung của hệ thống |
| 2 | Body text dùng `[Perspective/Warp]` placeholder — cần hiển thị động | Chèn đúng tên công cụ đang có trên Print Area | Đã có trong AC |
| 3 | Design minh họa popup trên **màn hình Skew** — Perspective/Warp chưa minh họa riêng | Hành vi và nội dung popup dùng chung cho tất cả công cụ, chỉ thay tên công cụ | Confirmed: cùng 1 quy tắc, khác nội dung động |
| 4 | Keyboard interaction chưa define | Escape đóng popup? Enter trigger Apply hay Cancel? | Cần confirm hoặc theo chuẩn: Esc = Cancel |

## Design Gaps Summary

> [!WARNING]
> **Cần Designer confirm:**
> 1. Hover/Active states cho buttons (hoặc confirm dùng standard DS hover)
> 2. *(Optional)* Keyboard interaction rules — không bắt buộc, nếu dev làm được thì càng tốt
